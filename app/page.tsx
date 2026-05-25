import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex-1">
      {/* Hero Section */}
      <section className="relative flex min-h-screen items-center overflow-hidden py-20">
          <div className="absolute inset-0 -z-20 h-full w-full">
            <video
              className="h-full w-full object-cover"
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              poster="/images/landing-video-poster.jpg"
              aria-hidden="true"
            >
              <source src="/videos/landing-bg.mp4" type="video/mp4" />
            </video>
            <div className="absolute inset-0 bg-white/70" />
          </div>

          <div className="absolute inset-0 -z-10 h-full w-full">
            <div className="absolute right-1/4 top-1/4 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl"></div>
            <div className="absolute bottom-1/3 left-1/3 h-80 w-80 rounded-full bg-amber-100/30 blur-3xl"></div>
          </div>
          
          <div className="mx-auto max-w-7xl px-6">
            <div className="animate-fadeInDown">
              <p className="mb-6 text-sm font-bold uppercase tracking-widest text-emerald-700">
                🌱 Welcome to Intelligent Farming
              </p>
              <h1 className="max-w-4xl text-5xl md:text-7xl font-black text-gradient leading-tight mb-6">
                AlphaCrop AI
              </h1>
            </div>
            
            <p className="mt-8 max-w-3xl text-lg text-slate-700 leading-relaxed animate-fadeInUp" style={{ animationDelay: '0.2s' }}>
              Harness the power of Agentic AI and voice-driven insights to optimize your crop selection. 
              AlphaChat analyzes weather patterns, soil composition, and market trends to deliver 
              personalized crop recommendations that maximize your yield and profitability.
            </p>
            
            <div className="mt-12 flex flex-col sm:flex-row gap-4 animate-fadeInUp" style={{ animationDelay: '0.4s' }}>
              <a className="rounded-full bg-emerald-700 px-8 py-4 text-lg font-semibold text-white hover:bg-emerald-800 transition-smooth shadow-lg hover:shadow-xl inline-block text-center" href="/dashboard">
                🚀 Get Started
              </a>
              <a className="rounded-full border-2 border-emerald-700 px-8 py-4 text-lg font-semibold text-emerald-700 hover:bg-emerald-50 transition-smooth inline-block text-center" href="/login">
                Sign In
              </a>
            </div>
          </div>
      </section>

        {/* Features Section */}
        <section id="features" className="py-20 md:py-28 bg-white/50 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-6">
            <div className="text-center mb-16">
              <h2 className="text-4xl md:text-5xl font-black text-emerald-900 mb-4">
                Powerful Features
              </h2>
              <p className="text-lg text-slate-600 max-w-2xl mx-auto">
                Everything you need to make smarter farming decisions
              </p>
            </div>
            
            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  icon: '🌤️',
                  title: 'Real-time Weather',
                  description: 'Live weather data and 7-day forecasts powered by OpenWeatherMap'
                },
                {
                  icon: '🪨',
                  title: 'Soil Analysis',
                  description: 'Detailed soil composition metrics from SoilGrids ISRIC database'
                },
                {
                  icon: '💰',
                  title: 'Market Intelligence',
                  description: 'Current crop prices and profitability analysis for informed decisions'
                },
                {
                  icon: '🎙️',
                  title: 'AlphaChat Voice AI',
                  description: 'Speak to our AI in Marathi, Hindi, or English for instant crop advice and insights'
                },
                {
                  icon: '📊',
                  title: 'Yield Prediction',
                  description: 'Estimated yields with risk assessment and advisory insights'
                },
                {
                  icon: '🔐',
                  title: 'Secure & Fast',
                  description: 'Firebase-backed authentication with optimized cloud infrastructure'
                }
              ].map((feature, idx) => (
                <div key={idx} className="group relative glass rounded-2xl p-8 hover:shadow-xl transition-smooth">
                  <div className="absolute inset-0 bg-gradient-to-br from-emerald-100/0 to-emerald-100/40 rounded-2xl opacity-0 group-hover:opacity-100 transition-smooth"></div>
                  <div className="relative z-10">
                    <div className="text-4xl mb-4">{feature.icon}</div>
                    <h3 className="text-xl font-bold text-emerald-900 mb-2">{feature.title}</h3>
                    <p className="text-slate-600">{feature.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
      </section>

        {/* CTA Section */}
        <section className="py-20 md:py-28">
          <div className="mx-auto max-w-4xl px-6 text-center">
            <h2 className="text-4xl md:text-5xl font-black text-emerald-900 mb-6">
              Ready to Transform Your Farm?
            </h2>
            <p className="text-lg text-slate-700 mb-10 max-w-2xl mx-auto">
              Join thousands of farmers using AlphaCrop AI to maximize their yields and profits.
            </p>
            <Link className="rounded-full bg-emerald-700 px-10 py-4 text-lg font-semibold text-white hover:bg-emerald-800 transition-smooth shadow-lg hover:shadow-xl inline-block" href="/dashboard">
              Start Your Journey →
            </Link>
          </div>
      </section>
    </main>
  );
}
