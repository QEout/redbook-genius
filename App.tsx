import React, { useState } from 'react';
import PostPreview from './components/PostPreview';
import Controls from './components/Controls';
import { VibeType, PostState, GeneratedContent } from './types';
import { generatePostContent, generateImageFromTopic, optimizeImage } from './services/geminiService';
import JSZip from 'jszip';

const App: React.FC = () => {
  const [state, setState] = useState<PostState>({
    imageFiles: [],
    imagePreviewUrls: [],
    topic: '',
    vibe: VibeType.AUTHENTIC,
    isLoading: false,
    result: null,
    error: null,
    isOptimized: false,
  });

  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);

  // Helper: Convert Base64 string to File object
  const base64ToFile = (base64Data: string, filename: string): File => {
    const byteString = atob(base64Data);
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) {
      ia[i] = byteString.charCodeAt(i);
    }
    // Gemini output is typically JPEG or PNG. We default to JPEG for photo-realistic output.
    const blob = new Blob([ab], { type: 'image/jpeg' }); 
    return new File([blob], filename, { type: 'image/jpeg' });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const allFiles: File[] = Array.from(e.target.files);
      
      // 过滤只支持 JPG 和 PNG 格式
      const validFiles = allFiles.filter(file => {
        const type = file.type.toLowerCase();
        return type === 'image/jpeg' || type === 'image/jpg' || type === 'image/png';
      });

      if (validFiles.length === 0) {
        setState(prev => ({ ...prev, error: "仅支持 JPG 和 PNG 格式的图片" }));
        e.target.value = '';
        return;
      }

      if (validFiles.length < allFiles.length) {
        setState(prev => ({ ...prev, error: `已过滤 ${allFiles.length - validFiles.length} 个不支持的格式` }));
      }

      const newUrls = validFiles.map(file => URL.createObjectURL(file));

      setState(prev => ({
        ...prev,
        imageFiles: [...prev.imageFiles, ...validFiles],
        imagePreviewUrls: [...prev.imagePreviewUrls, ...newUrls],
        originalImageFiles: undefined,
        isOptimized: false,
        result: null,
        error: validFiles.length < allFiles.length ? prev.error : null
      }));
      
      // Reset input so re-uploading the same file works if needed
      e.target.value = '';
    }
  };

  const handleRemoveImage = (index: number) => {
    const urlToRemove = state.imagePreviewUrls[index];
    URL.revokeObjectURL(urlToRemove);

    setState(prev => {
        const newFiles = [...prev.imageFiles];
        newFiles.splice(index, 1);
        const newUrls = [...prev.imagePreviewUrls];
        newUrls.splice(index, 1);

        return {
            ...prev,
            imageFiles: newFiles,
            imagePreviewUrls: newUrls,
            originalImageFiles: undefined,
            isOptimized: false,
            result: null
        };
    });
  };

  const handleClearImages = () => {
    state.imagePreviewUrls.forEach(url => URL.revokeObjectURL(url));
    setState(prev => ({
      ...prev,
      imageFiles: [],
      imagePreviewUrls: [],
      originalImageFiles: undefined,
      isOptimized: false,
      result: null
    }));
  };

  const handleGenerateImage = async () => {
    if (!state.topic) {
        setState(prev => ({ ...prev, error: "请先输入笔记主题" }));
        return;
    }
    setIsGeneratingImage(true);
    setState(prev => ({ ...prev, error: null }));

    try {
        const base64Str = await generateImageFromTopic(state.topic);
        const file = base64ToFile(base64Str, `ai-generated-${Date.now()}.jpg`);
        const url = URL.createObjectURL(file);

        // For generated image, we replace existing logic to keep it focused on the new generation
        state.imagePreviewUrls.forEach(u => URL.revokeObjectURL(u));

        setState(prev => ({
            ...prev,
            imageFiles: [file],
            imagePreviewUrls: [url],
            originalImageFiles: undefined, // New generation resets history
            isOptimized: false,
            result: null // Reset text result as images changed
        }));
    } catch (err) {
        console.error(err);
        setState(prev => ({ ...prev, error: "图片生成失败，请重试。" }));
    } finally {
        setIsGeneratingImage(false);
    }
  };

  const handleOptimizeImage = async (prompt: string, referenceFile?: File) => {
    if (state.imageFiles.length === 0) return;
    setIsOptimizing(true);
    setState(prev => ({ ...prev, error: null }));

    try {
        // Save current files as original before optimizing if not already saved
        const originals = state.originalImageFiles || [...state.imageFiles];

        // Optimize top 3 images to avoid hitting limits or taking too long
        const filesToOptimize = state.imageFiles.slice(0, 3);
        
        const optimizedFiles = await Promise.all(filesToOptimize.map(async (file, idx) => {
            // Pass the user prompt and reference file to service
            const base64Str = await optimizeImage(file, prompt, referenceFile);
            return base64ToFile(base64Str, `optimized-${file.name}.jpg`);
        }));

        const newUrls = optimizedFiles.map(file => URL.createObjectURL(file));

        // Revoke old urls (visuals only)
        state.imagePreviewUrls.forEach(u => URL.revokeObjectURL(u));

        setState(prev => ({
            ...prev,
            imageFiles: optimizedFiles,
            imagePreviewUrls: newUrls,
            originalImageFiles: originals,
            isOptimized: true,
            result: null // Reset text result as images changed
        }));

    } catch (err) {
        console.error(err);
        setState(prev => ({ ...prev, error: "图片美化失败，请重试。" }));
    } finally {
        setIsOptimizing(false);
    }
  };

  const handleRestoreImages = () => {
      if (!state.originalImageFiles) return;
      
      // Revoke current (optimized) URLs
      state.imagePreviewUrls.forEach(u => URL.revokeObjectURL(u));
      
      const originalUrls = state.originalImageFiles.map(f => URL.createObjectURL(f));
      
      setState(prev => ({
          ...prev,
          imageFiles: prev.originalImageFiles || [],
          imagePreviewUrls: originalUrls,
          originalImageFiles: undefined,
          isOptimized: false,
          result: null
      }));
  };

  const handleGenerate = async () => {
    if (state.imageFiles.length === 0 || !state.topic) return;

    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const content = await generatePostContent(
        state.imageFiles,
        state.topic,
        state.vibe
      );
      setState(prev => ({ ...prev, result: content, isLoading: false }));
    } catch (error) {
      console.error(error);
      setState(prev => ({ 
        ...prev, 
        isLoading: false, 
        error: "生成失败，请检查网络或 API Key。" 
      }));
    }
  };

  const handleUpdateData = (field: keyof GeneratedContent, value: string) => {
    if (!state.result) return;
    setState(prev => ({
      ...prev,
      result: prev.result ? { ...prev.result, [field]: value } : null
    }));
  };

  const handleSaveImages = () => {
    if (state.imageFiles.length === 0) return;

    // 逐个下载图片（移动端友好）
    state.imageFiles.forEach((file, index) => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = `小红书图片_${index + 1}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // 延迟避免浏览器阻止多次下载
      if (index < state.imageFiles.length - 1) {
        setTimeout(() => {}, 100);
      }
    });
  };

  const handleExport = async () => {
    if (!state.result || state.imageFiles.length === 0) return;

    try {
      const zip = new JSZip();
      
      // 1. Add Images
      state.imageFiles.forEach((file, index) => {
        const ext = file.name.split('.').pop() || 'jpg';
        zip.file(`image_${index + 1}.${ext}`, file);
      });

      // 2. Add Text Content
      const textContent = `标题：\n${state.result.title}\n\n内容：\n${state.result.content}\n\n标签：\n${state.result.tags.map(t => `#${t}`).join(' ')}`;
      zip.file("post_content.txt", textContent);

      // 3. Generate Zip Blob
      const content = await zip.generateAsync({ type: "blob" });
      
      // 4. Download
      const link = document.createElement("a");
      link.href = URL.createObjectURL(content);
      link.download = `小红书笔记_${Date.now()}.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      console.error("Export failed", e);
      setState(prev => ({ ...prev, error: "导出失败，请重试" }));
    }
  };

  // Helper to construct full text for copy
  const fullGeneratedText = state.result 
    ? `${state.result.title}\n\n${state.result.content}\n\n${state.result.tags.map(t => `#${t}`).join(' ')}`
    : null;

  return (
    <div className="min-h-screen bg-[#f8f8f8] text-gray-900 pb-12 font-sans selection:bg-[#ff2442]/20 selection:text-[#ff2442]">
      {/* Navbar */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-100 px-6 py-4 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2.5">
             <img src="/favicon.ico" alt="小红书大师" className="w-9 h-9" />
             <span className="text-xl font-bold tracking-tight text-gray-900">小红书<span className="text-[#ff2442]">大师</span></span>
          </div>
          <div className="text-xs font-medium text-green-500 hidden sm:flex items-center gap-2 bg-gray-50 px-3 py-1.5 rounded-full border border-gray-100">
            <span className="w-2 h-2 rounded-full bg-green-500"></span>
           完全免费
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:h-[calc(100vh-140px)]">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-5 h-full min-h-[600px]">
            <Controls 
              topic={state.topic}
              setTopic={(t) => setState(prev => ({ ...prev, topic: t }))}
              vibe={state.vibe}
              setVibe={(v) => setState(prev => ({ ...prev, vibe: v }))}
              onImageUpload={handleImageUpload}
              onRemoveImage={handleRemoveImage}
              onClearImages={handleClearImages}
              onGenerate={handleGenerate}
              onGenerateImage={handleGenerateImage}
              onOptimizeImage={handleOptimizeImage}
              onRestoreImages={handleRestoreImages}
              onSaveImages={handleSaveImages}
              onExport={handleExport}
              isGenerating={state.isLoading}
              isGeneratingImage={isGeneratingImage}
              isOptimizing={isOptimizing}
              isOptimized={state.isOptimized}
              imageCount={state.imageFiles.length}
              generatedText={fullGeneratedText}
              imageFiles={state.imageFiles}
              imagePreviewUrls={state.imagePreviewUrls}
            />
          </div>

          {/* Right Column: Preview */}
          <div className="lg:col-span-7 h-full flex items-center justify-center bg-white rounded-[2.5rem] border border-gray-200 p-8 shadow-xl shadow-gray-100">
            <div className="w-full h-full flex flex-col items-center justify-center relative">
               {state.error && (
                 <div className="absolute top-0 left-0 right-0 bg-red-50 text-red-600 px-4 py-3 rounded-2xl border border-red-100 text-sm mb-4 text-center z-50 shadow-sm mx-4 mt-4 animate-in slide-in-from-top-2">
                   {state.error}
                 </div>
               )}
               <PostPreview 
                  imagePreviewUrls={state.imagePreviewUrls}
                  data={state.result}
                  isLoading={state.isLoading}
                  onUpdateData={handleUpdateData}
               />
            </div>
          </div>

        </div>
      </main>
    </div>
  );
};

export default App;