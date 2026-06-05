import { useState } from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CaseCard from '@/components/CaseCard';

const casesData = [
  {
    id: 1,
    title: '《星际迷航：觉醒》',
    description: '全AI生成的科幻漫剧，讲述人类在星际边缘的探索与觉醒。',
    coverUrl: 'https://images.unsplash.com/photo-1614729939124-032f0b56c9ce?auto=format&fit=crop&w=800&q=80',
    type: 'video' as const,
  },
  {
    id: 2,
    title: '《赛博都市 2077》',
    description: '霓虹闪烁的未来都市，AI侦探的悬疑破案之旅。',
    coverUrl: 'https://images.unsplash.com/photo-1542779283-429940ce8336?auto=format&fit=crop&w=800&q=80',
    type: 'image' as const,
  },
  {
    id: 3,
    title: '《幻梦奇缘》',
    description: '结合二次元画风与奇幻魔法，打造沉浸式视觉体验。',
    coverUrl: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=800&q=80',
    type: 'video' as const,
  },
  {
    id: 4,
    title: '《深渊之光》',
    description: '暗黑系机甲战斗漫剧，展现极致的张力与特效。',
    coverUrl: 'https://images.unsplash.com/photo-1634152962476-4b8a00e1915c?auto=format&fit=crop&w=800&q=80',
    type: 'image' as const,
  },
  {
    id: 5,
    title: '《时空旅人》',
    description: '跨越千年的爱恋与冒险，唯美古风与现代科技的碰撞。',
    coverUrl: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=800&q=80',
    type: 'video' as const,
  },
  {
    id: 6,
    title: '《异界召唤》',
    description: '热血王道漫剧，AI辅助生成流畅的战斗分镜。',
    coverUrl: 'https://images.unsplash.com/photo-1560972550-aba3456b5564?auto=format&fit=crop&w=800&q=80',
    type: 'image' as const,
  },
];

export default function Cases() {
  const [activeCategory, setActiveCategory] = useState('all');

  const categories = [
    { id: 'all', name: '全部作品' },
    { id: 'video', name: '动态漫剧' },
    { id: 'image', name: '静态插画' },
  ];

  const filteredCases = casesData.filter(
    (c) => activeCategory === 'all' || c.type === activeCategory
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans">
      <Header />
      
      <main className="flex-grow pt-24 pb-16">
        <div className="max-w-7xl mx-auto px-6">
          {/* 页面标题区 */}
          <div className="text-center mb-12">
            <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 mb-4">
              探索无限可能
            </h1>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">
              我们利用前沿的 AI 技术，打破传统创作边界，为您呈现极具视觉冲击力的二次元漫剧与插画作品。
            </p>
          </div>

          {/* 分类筛选 */}
          <div className="flex justify-center gap-4 mb-12">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-6 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
                  activeCategory === cat.id
                    ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(147,51,234,0.5)]'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 hover:text-slate-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* 案例网格 */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredCases.map((item) => (
              <CaseCard
                key={item.id}
                title={item.title}
                description={item.description}
                coverUrl={item.coverUrl}
                type={item.type}
              />
            ))}
          </div>

          {/* 空状态 */}
          {filteredCases.length === 0 && (
            <div className="text-center py-20 text-slate-500">
              暂无相关作品
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
