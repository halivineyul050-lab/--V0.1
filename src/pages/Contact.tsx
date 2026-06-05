import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { toast } from "@/base_util";
import { Mail, Phone, MapPin, Copy } from "lucide-react";

export default function Contact() {
  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text).then(() => {
      toast.success(`${label}复制成功`);
    }).catch(() => {
      toast.error("复制失败，请手动复制");
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-300 flex flex-col font-sans selection:bg-cyan-500/30">
      <Header />
      
      <main className="flex-grow">
        {/* Hero Section */}
        <section className="relative py-20 overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-900/20 via-slate-950 to-slate-950"></div>
          <div className="max-w-7xl mx-auto px-6 relative z-10 text-center">
            <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-violet-500 mb-6">
              联系我们
            </h1>
            <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto">
              开启您的AI漫剧创作之旅，期待与您的合作
            </p>
          </div>
        </section>

        {/* Contact Info Section */}
        <section className="py-16">
          <div className="max-w-5xl mx-auto px-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              
              {/* Email */}
              <div className="bg-slate-900/50 border border-slate-800/50 rounded-xl p-8 text-center hover:border-cyan-500/50 transition-all duration-300 group shadow-lg shadow-black/20">
                <div className="w-16 h-16 mx-auto bg-slate-800 rounded-full flex items-center justify-center mb-6 group-hover:bg-cyan-500/20 transition-colors duration-300">
                  <Mail className="w-8 h-8 text-cyan-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-100 mb-2">商务合作</h3>
                <p className="text-slate-400 mb-6">business@aianime.com</p>
                <button 
                  onClick={() => handleCopy("business@aianime.com", "邮箱")}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-cyan-600 hover:text-white transition-colors duration-200"
                >
                  <Copy className="w-4 h-4" />
                  <span>复制邮箱</span>
                </button>
              </div>

              {/* Phone */}
              <div className="bg-slate-900/50 border border-slate-800/50 rounded-xl p-8 text-center hover:border-violet-500/50 transition-all duration-300 group shadow-lg shadow-black/20">
                <div className="w-16 h-16 mx-auto bg-slate-800 rounded-full flex items-center justify-center mb-6 group-hover:bg-violet-500/20 transition-colors duration-300">
                  <Phone className="w-8 h-8 text-violet-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-100 mb-2">联系电话</h3>
                <p className="text-slate-400 mb-6">+86 400-123-4567</p>
                <button 
                  onClick={() => handleCopy("+86 400-123-4567", "电话")}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-violet-600 hover:text-white transition-colors duration-200"
                >
                  <Copy className="w-4 h-4" />
                  <span>复制电话</span>
                </button>
              </div>

              {/* Address */}
              <div className="bg-slate-900/50 border border-slate-800/50 rounded-xl p-8 text-center hover:border-emerald-500/50 transition-all duration-300 group shadow-lg shadow-black/20">
                <div className="w-16 h-16 mx-auto bg-slate-800 rounded-full flex items-center justify-center mb-6 group-hover:bg-emerald-500/20 transition-colors duration-300">
                  <MapPin className="w-8 h-8 text-emerald-400" />
                </div>
                <h3 className="text-xl font-semibold text-slate-100 mb-2">公司地址</h3>
                <p className="text-slate-400 mb-6">上海市浦东新区张江高科技园区AI创新中心</p>
                <button 
                  onClick={() => handleCopy("上海市浦东新区张江高科技园区AI创新中心", "地址")}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-emerald-600 hover:text-white transition-colors duration-200"
                >
                  <Copy className="w-4 h-4" />
                  <span>复制地址</span>
                </button>
              </div>

            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
