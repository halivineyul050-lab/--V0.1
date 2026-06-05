import { Play } from 'lucide-react';

export interface CaseCardProps {
  title: string;
  description: string;
  coverUrl: string;
  type?: 'image' | 'video';
  onClick?: () => void;
}

export default function CaseCard({ title, description, coverUrl, type = 'image', onClick }: CaseCardProps) {
  return (
    <div 
      className="group relative flex flex-col bg-slate-800/50 border border-slate-700/50 rounded-xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_0_20px_rgba(168,85,247,0.4)] hover:border-purple-500/50"
      onClick={onClick}
    >
      {/* 封面区域 */}
      <div className="relative aspect-video overflow-hidden bg-slate-900">
        <img 
          src={coverUrl} 
          alt={title} 
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
        />
        
        {/* 视频播放图标遮罩 */}
        {type === 'video' && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors duration-300">
            <div className="w-12 h-12 flex items-center justify-center rounded-full bg-purple-600/80 text-white backdrop-blur-sm transition-transform duration-300 group-hover:scale-110 group-hover:bg-purple-500">
              <Play className="w-6 h-6 ml-1 fill-current" />
            </div>
          </div>
        )}

        {/* 底部渐变遮罩，增加层次感 */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent opacity-60" />
      </div>

      {/* 内容区域 */}
      <div className="p-5 flex flex-col flex-grow">
        <h3 className="text-lg font-bold text-slate-100 mb-2 group-hover:text-purple-400 transition-colors duration-300 line-clamp-1">
          {title}
        </h3>
        <p className="text-sm text-slate-400 line-clamp-2 flex-grow">
          {description}
        </p>
        
        {/* 装饰性霓虹线条 */}
        <div className="mt-4 h-0.5 w-12 bg-cyan-500/50 rounded-full transition-all duration-300 group-hover:w-full group-hover:bg-purple-500/80" />
      </div>
    </div>
  );
}
