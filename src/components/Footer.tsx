import { Sparkles, Twitter, Github, Mail, MessageCircle } from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  const quickLinks = [
    { name: '首页', href: '/' },
    { name: '案例展示', href: '/cases' },
    { name: '关于我们', href: '/about' },
    { name: '联系我们', href: '/contact' },
  ];

  const socialLinks = [
    { name: 'Twitter', icon: Twitter, href: '#' },
    { name: 'GitHub', icon: Github, href: '#' },
    { name: 'Discord', icon: MessageCircle, href: '#' },
    { name: 'Email', icon: Mail, href: 'mailto:contact@example.com' },
  ];

  return (
    <footer className="w-full border-t border-slate-800 bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3 lg:gap-12">
          {/* Brand & Description */}
          <div className="flex flex-col space-y-4">
            <a href="/" className="flex items-center gap-2 group w-fit">
              <div className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 border border-slate-700 group-hover:border-cyan-500/50 transition-colors duration-300">
                <Sparkles className="h-5 w-5 text-cyan-400 group-hover:text-purple-400 transition-colors duration-300" />
                <div className="absolute inset-0 rounded-lg bg-cyan-400/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                AI漫剧工坊
              </span>
            </a>
            <p className="text-sm text-slate-400 leading-relaxed max-w-xs">
              致力于将前沿AI技术与二次元动漫文化完美融合，为您打造极具视觉张力与情感共鸣的次世代漫剧体验。
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-slate-200 tracking-wider uppercase mb-4">
              快速链接
            </h3>
            <ul className="space-y-3">
              {quickLinks.map((link) => (
                <li key={link.name}>
                  <a
                    href={link.href}
                    className="text-sm text-slate-400 hover:text-cyan-400 transition-colors duration-200 flex items-center gap-2 group"
                  >
                    <span className="h-1 w-1 rounded-full bg-slate-700 group-hover:bg-cyan-400 transition-colors duration-200" />
                    {link.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Social Media */}
          <div>
            <h3 className="text-sm font-semibold text-slate-200 tracking-wider uppercase mb-4">
              关注我们
            </h3>
            <div className="flex space-x-4">
              {socialLinks.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.name}
                    href={social.href}
                    className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 border border-slate-800 text-slate-400 hover:border-purple-500/50 hover:text-purple-400 hover:bg-slate-800 transition-all duration-300 hover:shadow-[0_0_15px_rgba(168,85,247,0.2)]"
                    aria-label={social.name}
                  >
                    <Icon className="h-5 w-5" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-12 border-t border-slate-800/60 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-sm text-slate-500">
            &copy; {currentYear} AI漫剧工坊. 保留所有权利。
          </p>
          <div className="flex space-x-6 text-sm text-slate-500">
            <a href="#" className="hover:text-slate-300 transition-colors">隐私政策</a>
            <a href="#" className="hover:text-slate-300 transition-colors">服务条款</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
