import React, { useState, useEffect, useRef } from 'react';
import { GeneratedContent, Comment, EngagementStats } from '../types';
import { Heart, MessageCircle, Star, Share2, ArrowLeft, ChevronLeft, ChevronRight, Edit3, Cloud, RefreshCw } from 'lucide-react';
import { generateComments } from '../services/geminiService';

interface PostPreviewProps {
  imagePreviewUrls: string[];
  data: GeneratedContent | null;
  isLoading: boolean;
  onUpdateData: (field: keyof GeneratedContent, value: string) => void;
}

const PostPreview: React.FC<PostPreviewProps> = ({ imagePreviewUrls, data, isLoading, onUpdateData }) => {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [comments, setComments] = useState<Comment[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [engagement, setEngagement] = useState<EngagementStats | null>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const previousIsLoadingRef = useRef(isLoading);
  const hasGeneratedForCurrentDataRef = useRef(false);
  const savedScrollPositionRef = useRef(0);
  const isUserEditingRef = useRef(false);

  // 监听滚动事件，持续保存滚动位置
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      savedScrollPositionRef.current = container.scrollTop;
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  // Auto-resize textareas (保持滚动位置)
  useEffect(() => {
    if (titleRef.current && scrollContainerRef.current) {
      const scrollPosition = savedScrollPositionRef.current;
      titleRef.current.style.height = 'auto';
      titleRef.current.style.height = titleRef.current.scrollHeight + 'px';
      
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = scrollPosition;
        }
      });
    }
  }, [data?.title]);

  useEffect(() => {
    if (contentRef.current && scrollContainerRef.current) {
      const scrollPosition = savedScrollPositionRef.current;
      contentRef.current.style.height = 'auto';
      contentRef.current.style.height = contentRef.current.scrollHeight + 'px';
      
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = scrollPosition;
        }
      });
    }
  }, [data?.content]);

  // 只在 AI 首次生成内容完成时自动生成评论
  useEffect(() => {
    const wasLoading = previousIsLoadingRef.current;
    const isNowNotLoading = !isLoading;
    
    // 当从加载状态变为非加载状态，且有新数据时，触发评论生成
    if (wasLoading && isNowNotLoading && data && !hasGeneratedForCurrentDataRef.current) {
      hasGeneratedForCurrentDataRef.current = true;
      setIsLoadingComments(true);
      setComments([]);
      
      generateComments(data)
        .then(result => {
          setComments(result.comments);
          setEngagement(result.engagement);
        })
        .catch(err => {
          console.error('Failed to generate comments:', err);
        })
        .finally(() => {
          setIsLoadingComments(false);
        });
    }
    
    // 当没有数据时，重置状态
    if (!data) {
      setComments([]);
      setEngagement(null);
      hasGeneratedForCurrentDataRef.current = false;
    }
    
    // 更新上一次的 loading 状态
    previousIsLoadingRef.current = isLoading;
  }, [data, isLoading]);

  const handleRegenerateComments = () => {
    if (!data || isLoadingComments) return;
    
    // 保存当前滚动位置
    const scrollPosition = savedScrollPositionRef.current;
    
    setIsLoadingComments(true);
    setComments([]);
    
    generateComments(data)
      .then(result => {
        setComments(result.comments);
        setEngagement(result.engagement);
        
        // 恢复滚动位置
        requestAnimationFrame(() => {
          if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = scrollPosition;
            savedScrollPositionRef.current = scrollPosition;
          }
        });
      })
      .catch(err => {
        console.error('Failed to generate comments:', err);
      })
      .finally(() => {
        setIsLoadingComments(false);
      });
  };

  const handleUpdateData = (field: keyof GeneratedContent, value: string) => {
    isUserEditingRef.current = true;
    onUpdateData(field, value);
    
    // 在下一帧确保滚动位置
    requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = savedScrollPositionRef.current;
      }
    });
  };

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeImageIndex < imagePreviewUrls.length - 1) {
      setActiveImageIndex(activeImageIndex + 1);
    }
  };

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (activeImageIndex > 0) {
      setActiveImageIndex(activeImageIndex - 1);
    }
  };

  const currentImageUrl = imagePreviewUrls.length > 0 
    ? imagePreviewUrls[Math.min(activeImageIndex, imagePreviewUrls.length - 1)] 
    : null;
    
  const totalImages = imagePreviewUrls.length;
  const displayIndex = Math.min(activeImageIndex, totalImages - 1) + 1;

  if (!currentImageUrl) {
    return (
      <div className="w-full h-full min-h-[500px] flex flex-col items-center justify-center bg-gray-100 rounded-3xl text-gray-400 border-2 border-dashed border-gray-200">
        <p>预览区域</p>
        <p className="text-sm">上传图片后生成预览</p>
      </div>
    );
  }

  return (
    <div className="relative w-full max-w-[375px] mx-auto bg-white rounded-[2rem] shadow-2xl overflow-hidden border border-gray-200 flex flex-col h-[750px]">
      {/* Fake Status Bar */}
      <div className="h-12 bg-white flex justify-between items-center px-6 pt-2 z-10 sticky top-0">
        <span className="font-semibold text-sm text-gray-900">9:41</span>
        <div className="flex space-x-1">
           <div className="w-4 h-4 rounded-full border border-gray-300"></div>
           <div className="w-4 h-4 bg-black rounded-full"></div>
        </div>
      </div>

      {/* App Header */}
      <div className="flex justify-between items-center px-4 py-2 sticky top-12 bg-white z-10 border-b border-gray-50">
        <ArrowLeft className="w-6 h-6 text-gray-700" />
        <div className="flex items-center space-x-2">
            <img src="https://picsum.photos/40/40" alt="avatar" className="w-8 h-8 rounded-full border border-gray-100" />
            <span className="text-sm font-medium text-gray-700">小红薯精选</span>
            <button className="bg-[#ff2442] text-white text-xs px-3 py-1 rounded-full font-medium">关注</button>
        </div>
        <Share2 className="w-5 h-5 text-gray-700" />
      </div>

      {/* Scrollable Content */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto no-scrollbar pb-20 relative">
        {isLoading && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-20 flex flex-col items-center justify-center space-y-4">
            <div className="w-10 h-10 border-4 border-[#ff2442] border-t-transparent rounded-full animate-spin"></div>
            <p className="text-[#ff2442] font-medium animate-pulse">AI 正在疯狂创作中...</p>
          </div>
        )}

        {/* Image Carousel */}
        <div className="relative w-full aspect-[3/4] bg-gray-100 group">
             <img 
              src={currentImageUrl} 
              alt={`Uploaded ${displayIndex}`} 
              className="w-full h-full object-cover transition-opacity duration-300" 
            />
            
            {/* Image Counter Badge */}
            <div className="absolute bottom-3 right-3 bg-black/50 px-2 py-0.5 rounded-full text-white text-xs">
                {displayIndex}/{totalImages}
            </div>

            {/* Navigation Arrows */}
            {totalImages > 1 && (
              <>
                <button 
                  onClick={prevImage}
                  disabled={displayIndex === 1}
                  className={`absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/20 text-white backdrop-blur-sm transition-opacity ${displayIndex === 1 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button 
                  onClick={nextImage}
                  disabled={displayIndex === totalImages}
                  className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/20 text-white backdrop-blur-sm transition-opacity ${displayIndex === totalImages ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Dots Indicator */}
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex space-x-1.5">
                  {imagePreviewUrls.map((_, idx) => (
                    <div 
                      key={idx} 
                      className={`w-1.5 h-1.5 rounded-full transition-all ${idx === (displayIndex - 1) ? 'bg-[#ff2442] w-3' : 'bg-white/60'}`} 
                    />
                  ))}
                </div>
              </>
            )}
        </div>

        {/* Content Body - Editable */}
        <div className="p-4 group/edit">
          {/* Title */}
          <div className="relative">
             <textarea
                ref={titleRef}
                value={data?.title || ''}
                onChange={(e) => handleUpdateData('title', e.target.value)}
                placeholder={data ? "输入标题" : "等待生成标题..."}
                rows={1}
                className="w-full text-lg font-bold text-gray-900 mb-2 leading-snug bg-transparent border-none outline-none resize-none placeholder-gray-300 focus:placeholder-gray-200"
                style={{ minHeight: '1.75em' }}
             />
             <Edit3 className="w-3 h-3 text-gray-300 absolute top-1 right-0 opacity-0 group-hover/edit:opacity-100 transition-opacity pointer-events-none" />
          </div>
          
          {/* Content */}
          <textarea
            ref={contentRef}
            value={data?.content || ''}
            onChange={(e) => handleUpdateData('content', e.target.value)}
            placeholder={data ? "输入正文内容" : "等待 AI 生成爆款文案...\n\n这里将会显示根据您的图片和主题自动生成的精彩内容。\n\n(生成后您可以直接在这里编辑修改)"}
            className="w-full text-gray-800 text-[15px] leading-relaxed whitespace-pre-wrap bg-transparent border-none outline-none resize-none placeholder-gray-300 focus:placeholder-gray-200"
            style={{ minHeight: '150px' }}
          />

          <div className="mt-4 flex flex-wrap gap-2 text-[#13386c] text-[15px]">
            {data?.tags?.map((tag, index) => (
              <span key={index}>#{tag}</span>
            ))}
            {!data?.tags && <span>#小红书 #生活碎片 #日常</span>}
          </div>
          
          <div className="mt-6 text-xs text-gray-400">
            {new Date().toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })} 上海

          </div>
          
          <div className="my-6 border-t border-gray-100"></div>

          {/* Comments Section - AI Generated */}
          <div className="space-y-4">
             {isLoadingComments ? (
               <>
                 <div className="text-sm text-gray-500">预测评论中...</div>
                 <div className="space-y-3">
                   {[1, 2, 3].map(i => (
                     <div key={i} className="flex space-x-3 animate-pulse">
                       <div className="w-8 h-8 bg-gray-200 rounded-full flex-shrink-0"></div>
                       <div className="flex-1 space-y-2">
                         <div className="h-3 bg-gray-200 rounded w-20"></div>
                         <div className="h-3 bg-gray-200 rounded w-full"></div>
                       </div>
                     </div>
                   ))}
                 </div>
               </>
             ) : comments.length > 0 ? (
               <>
                 <div className="text-sm text-gray-500">共 {comments.length}+ 条评论</div>
                 {comments.slice(0, 6).map((comment, idx) => (
                   <div key={idx} className="flex space-x-3">
                     <div className="w-8 h-8 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex-shrink-0 flex items-center justify-center text-xs text-gray-600 font-medium">
                       {comment.username.charAt(0)}
                     </div>
                     <div>
                       <div className="text-xs text-gray-500 mb-0.5">{comment.username}</div>
                       <div className="text-sm text-gray-800">{comment.content}</div>
                     </div>
                   </div>
                 ))}
               </>
             ) : (
               <div className="flex flex-col items-center justify-center py-12 space-y-3">
                 <div className="relative">
                   <Cloud className="w-16 h-16 text-gray-300" />
                   <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex space-x-1">
                     <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                     <div className="w-1.5 h-1.5 rounded-full bg-gray-400"></div>
                   </div>
                 </div>
                 <p className="text-sm text-gray-400">这是一片荒草地</p>
                 <p className="text-xs text-gray-300">生成帖子后可预测热度</p>
               </div>
             )}
          </div>
        </div>
      </div>

      {/* Bottom Action Bar - AI Generated Stats */}
      <div className="h-[70px] bg-white border-t border-gray-100 flex items-center justify-between px-6 absolute bottom-0 w-full">
         {comments.length > 0 && !isLoadingComments ? (
           <button 
             onClick={handleRegenerateComments}
             className="flex items-center space-x-2 bg-gray-100 hover:bg-gray-200 transition-colors rounded-full px-4 py-2 group"
           >
             <RefreshCw className="w-4 h-4 text-gray-600 group-hover:rotate-180 transition-transform duration-500" />
             <span className="text-sm text-gray-600 font-medium">重新预测</span>
           </button>
         ) : (
           <div className="flex items-center space-x-2 bg-gray-100 rounded-full px-4 py-2 w-40">
             <span className="text-sm text-gray-400">说点什么...</span>
           </div>
         )}
         
         <div className="flex items-center space-x-5 text-gray-700">
            <div className="flex flex-col items-center">
                <Heart className={`w-6 h-6 ${isLoadingComments ? 'animate-pulse' : ''}`} />
                {engagement?.likes ? <span className="text-[10px] mt-0.5">{engagement?.likes}</span> : null}
            </div>
            <div className="flex flex-col items-center">
                <Star className={`w-6 h-6 ${isLoadingComments ? 'animate-pulse' : ''}`} />
                {engagement?.favorites ? <span className="text-[10px] mt-0.5">{engagement?.favorites}</span> : null}
            </div>
             <div className="flex flex-col items-center">
                <MessageCircle className={`w-6 h-6 ${isLoadingComments ? 'animate-pulse' : ''}`} />
                {engagement?.comments ? <span className="text-[10px] mt-0.5">{engagement?.comments}</span> : null}
            </div>
         </div>
      </div>
    </div>
  );
};

export default PostPreview;