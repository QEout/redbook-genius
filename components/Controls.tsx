import React, { useRef, useState } from 'react';
import { VibeType } from '../types';
import { Upload, Sparkles, Copy, Check, X, Wand2, ImagePlus, Loader2, Undo2, Images, Palette, Plus, Trash2, Download, Camera, Image } from 'lucide-react';

interface ControlsProps {
  topic: string;
  setTopic: (val: string) => void;
  vibe: VibeType;
  setVibe: (val: VibeType) => void;
  onImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: (index: number) => void;
  onClearImages: () => void;
  onGenerate: () => void;
  onGenerateImage: () => void;
  onOptimizeImage: (prompt: string, refFile?: File) => void;
  onRestoreImages: () => void;
  onSaveImages: () => void;
  onExport: () => void;
  isGenerating: boolean;
  isGeneratingImage: boolean;
  isOptimizing: boolean;
  isOptimized: boolean;
  imageCount: number;
  generatedText: string | null;
  imageFiles: File[];
  imagePreviewUrls: string[];
}

const Controls: React.FC<ControlsProps> = ({
  topic,
  setTopic,
  vibe,
  setVibe,
  onImageUpload,
  onRemoveImage,
  onClearImages,
  onGenerate,
  onGenerateImage,
  onOptimizeImage,
  onRestoreImages,
  onSaveImages,
  onExport,
  isGenerating,
  isGeneratingImage,
  isOptimizing,
  isOptimized,
  imageCount,
  generatedText,
  imageFiles,
  imagePreviewUrls
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const refFileInputRef = useRef<HTMLInputElement>(null);
  
  const [copied, setCopied] = React.useState(false);
  const [activeTab, setActiveTab] = useState<'upload' | 'optimize' | 'generate'>('upload');
  
  // Optimization State
  const [optPrompt, setOptPrompt] = useState('');
  const [refImage, setRefImage] = useState<File | null>(null);

  const handleCopy = () => {
    if (generatedText) {
      navigator.clipboard.writeText(generatedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRefUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setRefImage(e.target.files[0]);
    }
  };

  const triggerOptimization = () => {
    onOptimizeImage(optPrompt, refImage || undefined);
  };

  return (
    <div className="bg-white p-6 rounded-[2rem] shadow-xl shadow-gray-100/50 border border-white h-full flex flex-col backdrop-blur-xl bg-opacity-90">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <span className="text-[#ff2442] bg-[#ff2442]/10 p-1.5 rounded-lg">✦</span> 创作中心
        </h2>
        <p className="text-gray-500 text-sm mt-2 ml-1">AI 驱动的一站式小红书创作助手</p>
      </div>

      <div className="space-y-8 flex-1 overflow-y-auto no-scrollbar pr-1 pb-4">
        {/* 1. Content Strategy */}
        <div className="space-y-4">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                <div className="w-1 h-4 bg-[#ff2442] rounded-full"></div>
                内容策略
            </h3>
            
            <div className="space-y-4 pl-3">
                {/* Topic */}
                <div className="relative group">
                    <input
                        type="text"
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="输入笔记主题 (如: 周末探店)"
                        className="w-full px-4 py-3.5 bg-gray-50 rounded-2xl border border-gray-100 focus:border-[#ff2442] focus:bg-white focus:ring-4 focus:ring-[#ff2442]/10 transition-all outline-none text-gray-800 font-medium placeholder-gray-400"
                    />
                    <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-300 pointer-events-none group-focus-within:text-[#ff2442]">
                        <Palette className="w-4 h-4" />
                    </div>
                </div>

                {/* Vibe */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {Object.values(VibeType).map((v) => (
                    <button
                        key={v}
                        onClick={() => setVibe(v)}
                        className={`px-2 py-2.5 rounded-xl text-xs font-medium transition-all duration-300 border ${
                        vibe === v
                            ? 'bg-gray-900 text-white border-gray-900 shadow-lg shadow-gray-200 transform scale-105'
                            : 'bg-white text-gray-500 border-gray-100 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                    >
                        {v}
                    </button>
                    ))}
                </div>
            </div>
        </div>

        {/* 2. Visual Studio */}
        <div className="space-y-4">
             <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                    <div className="w-1 h-4 bg-purple-500 rounded-full"></div>
                    视觉工坊
                </h3>
                {imageCount > 0 && (
                     <span className="text-xs font-medium bg-green-100 text-green-700 px-2 py-0.5 rounded-full">
                        已选 {imageCount} 张
                     </span>
                )}
             </div>

            <div className="pl-3">
                {/* Visual Studio Container */}
                <div className="bg-gray-50 rounded-2xl p-1.5 border border-gray-100 shadow-inner">
                    {/* Tabs */}
                    <div className="flex gap-1 mb-2">
                        {[
                            { id: 'upload', label: '基础上传', icon: Upload },
                            { id: 'optimize', label: 'AI 修图', icon: Sparkles },
                            { id: 'generate', label: '文生图', icon: Wand2 }
                        ].map((tab) => (
                             <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-300 ${
                                    activeTab === tab.id 
                                    ? 'bg-white text-gray-900 shadow-md shadow-gray-200/50' 
                                    : 'text-gray-400 hover:text-gray-600 hover:bg-white/50'
                                }`}
                            >
                                <tab.icon className={`w-3.5 h-3.5 ${activeTab === tab.id ? (tab.id === 'optimize' ? 'text-purple-500' : (tab.id === 'generate' ? 'text-blue-500' : 'text-[#ff2442]')) : ''}`} />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Tab Content Area */}
                    <div className="bg-white rounded-xl border border-gray-100 p-4 min-h-[220px] flex flex-col relative">
                        
                        {/* MODE: UPLOAD */}
                        {activeTab === 'upload' && (
                            <div className="h-full flex flex-col">
                                {imageCount > 0 ? (
                                    <div className="flex-1 overflow-y-auto no-scrollbar max-h-[300px]">
                                        <div className="grid grid-cols-3 gap-3 pt-2 pl-2 pr-2 pb-2">
                                            {imagePreviewUrls.map((url, idx) => (
                                                <div key={idx} className="relative group">
                                                    <div className="aspect-square bg-gray-100 rounded-2xl overflow-hidden border border-gray-100 shadow-sm relative">
                                                        <img src={url} className="w-full h-full object-cover" alt={`upload-${idx}`} />
                                                    </div>
                                                    {/* Delete Button - Floating Top Right (Fixed Position) */}
                                                    <button 
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            onRemoveImage(idx);
                                                        }}
                                                        className="absolute -top-2 -right-2 bg-white text-gray-400 hover:text-red-500 hover:scale-110 rounded-full p-1 shadow-md border border-gray-100 transition-all z-10"
                                                    >
                                                        <X className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                            
                                            {/* Add Image Button in Grid */}
                                            <button 
                                                onClick={() => fileInputRef.current?.click()}
                                                className="aspect-square flex flex-col items-center justify-center bg-gray-50 rounded-2xl border border-gray-100 hover:bg-gray-100 hover:border-gray-200 transition-all group"
                                            >
                                                <div className="w-8 h-8 rounded-full bg-white shadow-sm flex items-center justify-center mb-1 group-hover:scale-110 transition-transform">
                                                    <Plus className="w-4 h-4 text-gray-400 group-hover:text-[#ff2442]" />
                                                </div>
                                                <span className="text-[10px] font-medium text-gray-400 group-hover:text-gray-600">加图</span>
                                            </button>
                                        </div>
                                        
                                        <div className="mt-4 flex justify-end">
                                            <button 
                                                onClick={onClearImages}
                                                className="text-xs text-red-400 hover:text-red-500 flex items-center gap-1 px-2 py-1 hover:bg-red-50 rounded-lg transition-colors"
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                                清空
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    <div 
                                        onClick={() => fileInputRef.current?.click()}
                                        className="h-full flex flex-col items-center justify-center rounded-xl transition-all cursor-pointer py-8 group"
                                    >
                                        <div className="w-12 h-12 bg-white shadow-sm rounded-full flex items-center justify-center mb-3 group-hover:scale-110 transition-transform text-gray-400 group-hover:text-[#ff2442]">
                                            <ImagePlus className="w-6 h-6" />
                                        </div>
                                        <span className="text-sm font-medium text-gray-600 group-hover:text-[#ff2442]">点击上传图片</span>
                                        <span className="text-xs text-gray-400 mt-1">支持 JPG、PNG 格式</span>
                                    </div>
                                )}
                                <input type="file" ref={fileInputRef} className="hidden" accept="image/jpeg,image/jpg,image/png" multiple onChange={onImageUpload} />
                            </div>
                        )}

                        {/* MODE: OPTIMIZE (AI STUDIO) */}
                        {activeTab === 'optimize' && (
                            <div className="space-y-4">
                                {isOptimized ? (
                                     <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
                                        <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                                            <Check className="w-6 h-6" />
                                        </div>
                                        <div>
                                            <h4 className="font-bold text-gray-900">图片已美化</h4>
                                            <p className="text-xs text-gray-500 mt-1">AI 已根据您的指令调整了图片质感</p>
                                        </div>
                                        <button 
                                            onClick={onRestoreImages}
                                            className="px-4 py-2 bg-gray-100 text-gray-600 rounded-xl text-xs font-medium hover:bg-gray-200 flex items-center gap-2"
                                        >
                                            <Undo2 className="w-3.5 h-3.5" /> 还原原图
                                        </button>
                                     </div>
                                ) : (
                                    <>
                                        {imageCount === 0 ? (
                                            <div className="text-center py-8 text-gray-400 text-sm">
                                                请先在“基础上传”标签页上传至少一张图片
                                            </div>
                                        ) : (
                                            <>
                                                {/* Controls */}
                                                <div className="grid grid-cols-2 gap-3">
                                                     {/* Source Preview (Small) */}
                                                     <div className="col-span-2 flex items-center gap-3 p-2 bg-gray-50 rounded-lg border border-gray-100">
                                                        <div className="w-10 h-10 rounded-md bg-gray-200 overflow-hidden flex-shrink-0">
                                                            <img src={imagePreviewUrls[0]} className="w-full h-full object-cover" alt="source" />
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            <span className="font-semibold text-gray-700 block">当前底图 ({imageCount}张)</span>
                                                            将对上传的图片进行优化
                                                        </div>
                                                     </div>

                                                     {/* Text Prompt */}
                                                     <div className="col-span-2">
                                                         <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">AI 修图指令</label>
                                                         <textarea 
                                                            value={optPrompt}
                                                            onChange={(e) => setOptPrompt(e.target.value)}
                                                            placeholder="例如: 调亮光线，增加温暖的日落氛围..."
                                                            className="w-full bg-gray-50 border border-gray-200 rounded-lg p-2 text-xs focus:border-purple-500 outline-none resize-none h-16"
                                                         />
                                                     </div>

                                                     {/* Reference Image Upload */}
                                                     <div className="col-span-2">
                                                          <label className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mb-1 block">参考图 (可选)</label>
                                                          <div 
                                                            onClick={() => refFileInputRef.current?.click()}
                                                            className="flex items-center gap-3 p-2 border border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-purple-50 hover:border-purple-300 transition-colors"
                                                          >
                                                                {refImage ? (
                                                                    <>
                                                                     <div className="w-8 h-8 rounded bg-gray-200 overflow-hidden">
                                                                        <img src={URL.createObjectURL(refImage)} className="w-full h-full object-cover" alt="ref" />
                                                                     </div>
                                                                     <div className="flex-1 text-xs text-gray-700 truncate">{refImage.name}</div>
                                                                     <X className="w-3 h-3 text-gray-400 hover:text-red-500" onClick={(e) => { e.stopPropagation(); setRefImage(null); }} />
                                                                    </>
                                                                ) : (
                                                                    <>
                                                                     <div className="w-8 h-8 rounded bg-gray-100 flex items-center justify-center text-gray-400">
                                                                        <Images className="w-4 h-4" />
                                                                     </div>
                                                                     <span className="text-xs text-gray-400">上传风格参考图...</span>
                                                                    </>
                                                                )}
                                                          </div>
                                                          <input type="file" ref={refFileInputRef} className="hidden" accept="image/jpeg,image/jpg,image/png" onChange={handleRefUpload} />
                                                     </div>
                                                </div>

                                                <button 
                                                    onClick={triggerOptimization}
                                                    disabled={isOptimizing}
                                                    className="w-full py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-purple-200 hover:shadow-purple-300 transform active:scale-95 transition-all flex items-center justify-center gap-2"
                                                >
                                                    {isOptimizing ? <Loader2 className="w-4 h-4 animate-spin"/> : <Sparkles className="w-4 h-4" />}
                                                    开始 AI 魔法修图
                                                </button>
                                            </>
                                        )}
                                    </>
                                )}
                            </div>
                        )}

                        {/* MODE: GENERATE (TEXT TO IMAGE) */}
                        {activeTab === 'generate' && (
                             <div className="flex flex-col h-full items-center justify-center text-center space-y-4 py-2">
                                <div className="p-3 bg-blue-50 text-blue-500 rounded-full">
                                    <Camera className="w-6 h-6" />
                                </div>
                                <div className="max-w-[200px]">
                                    <p className="text-sm font-bold text-gray-900">灵感文生图</p>
                                    <p className="text-xs text-gray-500 mt-1">根据“内容策略”中的主题自动绘制精美配图</p>
                                </div>
                                <button
                                    onClick={onGenerateImage}
                                    disabled={!topic || isGeneratingImage}
                                    className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                                        !topic 
                                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed' 
                                        : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-200'
                                    }`}
                                >
                                    {isGeneratingImage ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                                    {isGeneratingImage ? "正在绘图..." : "生成配图"}
                                </button>
                             </div>
                        )}
                    </div>
                </div>
            </div>
        </div>

        {/* Generate Post Button */}
        <div className="pt-4 pb-2 px-2">
            <button
            onClick={onGenerate}
            disabled={imageCount === 0 || !topic || isGenerating}
            className={`w-full py-4 rounded-2xl font-bold text-lg flex items-center justify-center gap-2 transition-all transform active:scale-[0.98] duration-200 ${
                imageCount === 0 || !topic || isGenerating
                ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                : 'bg-gradient-to-r from-[#ff2442] to-[#ff5c73] text-white shadow-lg shadow-[#ff2442]/20 hover:shadow-xl hover:shadow-[#ff2442]/30'
            }`}
            >
            {isGenerating ? (
                <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>文案撰写中...</span>
                </>
            ) : (
                <>
                <Sparkles className="w-5 h-5 fill-current" />
                <span>一键生成笔记</span>
                </>
            )}
            </button>

            {/* Action Row: Copy & Save */}
            {generatedText && (
                <div className="space-y-2 mt-3">
                    <div className="flex gap-2">
                        <button
                            onClick={handleCopy}
                            className="flex-1 py-3 rounded-2xl font-semibold text-xs text-gray-600 border border-gray-200 hover:bg-gray-50 flex items-center justify-center gap-2 transition-all"
                        >
                            {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                            {copied ? '已复制' : '复制文案'}
                        </button>
                        
                        <button
                            onClick={onSaveImages}
                            className="flex-1 py-3 rounded-2xl font-semibold text-xs text-white bg-[#ff2442] hover:bg-[#ff1a37] flex items-center justify-center gap-2 transition-all shadow-md"
                        >
                            <Image className="w-3.5 h-3.5" />
                            保存图片
                        </button>
                    </div>
                    
                    <button
                        onClick={onExport}
                        className="w-full py-2.5 rounded-2xl font-medium text-xs text-gray-500 border border-gray-200 hover:bg-gray-50 flex items-center justify-center gap-2 transition-all"
                    >
                        <Download className="w-3 h-3" />
                        打包下载 (ZIP)
                    </button>
                </div>
            )}
        </div>
      </div>
    </div>
  );
};

export default Controls;