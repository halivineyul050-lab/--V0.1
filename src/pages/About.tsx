import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Target, Eye, Rocket, Users } from 'lucide-react';

export default function About() {
  const teamMembers = [
    {
      name: 'Alex Chen',
      role: '创始人 & CEO',
      bio: '前知名动画工作室技术总监，拥有10年以上的CG渲染与AI图像生成经验。',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=200&h=200'
    },
    {
      name: 'Sarah Lin',
      role: '艺术总监',
      bio: '资深二次元插画师，曾主导多部千万级播放量漫剧的美术设定。',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=200&h=200'
    },
    {
      name: 'David Wang',
      role: 'AI 算法科学家',
      bio: '专注于大语言模型与扩散模型在影视工业化中的应用落地。',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=200&h=200'
    },
    {
      name: 'Yuki Tanaka',
      role: '剧本统筹',
      bio: '畅销轻小说作家，擅长将AI生成的创意转化为扣人心弦的剧本结构。',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&q=80&w=200&h=200'
    }
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 flex flex-col font-sans selection:bg-indigo-500/30">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative pt-32 pb-20 lg:pt-40 lg:pb-28 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-950 to-slate-950"></div>
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-3xl h-64 bg-purple-600/10 rounded-full blur-3xl"></div>
          
          <div className="relative max-w-7xl mx-auto px-6 text-center space-y-6">
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-500">
              关于我们
            </h1>
            <p className="max-w-2xl mx-auto text-lg md:text-xl text-slate-400 leading-relaxed">
              我们是一群热爱二次元文化与前沿科技的探索者，致力于用 AI 重塑漫剧创作的未来。
            </p>
          </div>
        </section>

        {/* Company Background */}
        <section className="py-20 bg-slate-900/30 border-y border-slate-800/50">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
              <div className="space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950/50 border border-indigo-500/30 text-indigo-300 text-sm font-medium">
                  <Rocket className="w-4 h-4" />
                  <span>我们的故事</span>
                </div>
                <h2 className="text-3xl md:text-4xl font-bold text-slate-100">
                  打破次元壁，让想象力自由生长
                </h2>
                <div className="space-y-4 text-slate-400 leading-relaxed">
                  <p>
                    成立于 2023 年，我们见证了生成式 AI 技术的爆发。然而，在二次元漫剧领域，创作者们依然面临着产能低下、成本高昂的痛点。
                  </p>
                  <p>
                    于是，我们将顶尖的 AI 算法与资深的影视工业经验相结合，打造了这套次世代漫剧创作引擎。从剧本生成、分镜设计到动态视效渲染，我们为创作者提供全链路的赋能。
                  </p>
                  <p>
                    我们相信，技术不应是艺术的替代品，而是放大创意的放大镜。在这里，每一个天马行空的想象，都能以最快的速度、最高的质量呈现在观众面前。
                  </p>
                </div>
              </div>
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 aspect-video">
                  <img 
                    src="https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&q=80&w=1200" 
                    alt="AI 创作过程" 
                    className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent"></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Vision & Mission */}
        <section className="py-24 relative">
          <div className="max-w-7xl mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-cyan-500/30 transition-colors duration-300">
                <div className="w-12 h-12 rounded-xl bg-cyan-950/50 border border-cyan-500/20 flex items-center justify-center mb-6">
                  <Eye className="w-6 h-6 text-cyan-400" />
                </div>
                <h3 className="text-2xl font-bold text-slate-100 mb-4">我们的愿景</h3>
                <p className="text-slate-400 leading-relaxed">
                  成为全球领先的 AI 漫剧创作平台，构建一个让所有创作者都能轻松实现动画梦想的生态系统。让优质的内容不再受限于制作门槛。
                </p>
              </div>
              <div className="p-8 rounded-2xl bg-slate-900/50 border border-slate-800 hover:border-purple-500/30 transition-colors duration-300">
                <div className="w-12 h-12 rounded-xl bg-purple-950/50 border border-purple-500/20 flex items-center justify-center mb-6">
                  <Target className="w-6 h-6 text-purple-400" />
                </div>
                <h3 className="text-2xl font-bold text-slate-100 mb-4">我们的使命</h3>
                <p className="text-slate-400 leading-relaxed">
                  通过持续的技术创新，提供工业级的 AI 创作工具。赋能个人创作者与工作室，大幅提升漫剧产出效率与视觉表现力。
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Team Section */}
        <section className="py-24 bg-slate-900/30 border-t border-slate-800/50">
          <div className="max-w-7xl mx-auto px-6">
            <div className="text-center mb-16 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-950/50 border border-indigo-500/30 text-indigo-300 text-sm font-medium">
                <Users className="w-4 h-4" />
                <span>核心团队</span>
              </div>
              <h2 className="text-3xl md:text-4xl font-bold text-slate-100">
                汇聚跨界精英
              </h2>
              <p className="text-slate-400 max-w-2xl mx-auto">
                我们的团队由资深动画人、AI 算法专家与产品极客组成，兼具艺术审美与技术硬实力。
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {teamMembers.map((member, index) => (
                <div 
                  key={index}
                  className="group p-6 rounded-2xl bg-slate-900 border border-slate-800 hover:border-indigo-500/50 transition-all duration-300 hover:shadow-[0_0_30px_rgba(79,70,229,0.1)] hover:-translate-y-1 text-center"
                >
                  <div className="relative w-24 h-24 mx-auto mb-6">
                    <div className="absolute inset-0 bg-gradient-to-tr from-cyan-500 to-purple-500 rounded-full blur opacity-40 group-hover:opacity-70 transition-opacity duration-300"></div>
                    <img 
                      src={member.avatar} 
                      alt={member.name} 
                      className="relative w-full h-full object-cover rounded-full border-2 border-slate-800 group-hover:border-indigo-400 transition-colors duration-300"
                    />
                  </div>
                  <h3 className="text-lg font-semibold text-slate-200 mb-1">{member.name}</h3>
                  <p className="text-indigo-400 text-sm font-medium mb-4">{member.role}</p>
                  <p className="text-slate-400 text-sm leading-relaxed">
                    {member.bio}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
