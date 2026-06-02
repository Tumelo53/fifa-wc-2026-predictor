import { Link } from "react-router-dom";
import { CountdownTimer } from "../components/CountdownTimer";
import { Trophy } from "../components/Trophy";

const stats = [
  { value: "48", label: "Teams" },
  { value: "12", label: "Groups" },
  { value: "104", label: "Matches" },
  { value: "16", label: "Venues" },
];

export function Home() {
  return (
    <div className="min-h-screen">
      {/* Hero */}
      <section className="relative bg-navy text-white overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-10 left-10 w-64 h-64 rounded-full border-2 border-white animate-spin-slow" />
          <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full border border-white animate-spin-slow" style={{ animationDirection: "reverse" }} />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <p className="text-gold font-semibold text-sm uppercase tracking-widest mb-3">
                United States &middot; Mexico &middot; Canada
              </p>
              <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6">
                Predict the{" "}
                <span className="text-gold">FIFA World Cup</span>{" "}
                2026
              </h1>
              <p className="text-gray-300 text-lg mb-8 max-w-lg">
                Build your tournament bracket, predict every match score, and
                see how your picks compare with AI-powered simulations.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 mb-10">
                <Link
                  to="/predictor"
                  className="inline-flex items-center justify-center px-6 py-3 bg-gold text-navy font-bold rounded-lg hover:bg-gold-dark transition-colors text-lg"
                >
                  Start My Prediction
                </Link>
                <Link
                  to="/bracket"
                  className="inline-flex items-center justify-center px-6 py-3 border-2 border-white/30 text-white font-semibold rounded-lg hover:bg-white/10 transition-colors text-lg"
                >
                  See AI Prediction
                </Link>
              </div>

              <div className="mb-2 text-sm text-gray-400 uppercase tracking-wider font-medium">
                Countdown to Kickoff
              </div>
              <CountdownTimer />
            </div>

            <div className="hidden lg:flex justify-center">
              <Trophy />
            </div>
          </div>
        </div>
      </section>

      {/* Stats Strip */}
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            {stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="text-3xl sm:text-4xl font-heading font-bold text-navy">
                  {stat.value}
                </div>
                <div className="text-sm text-slate font-medium uppercase tracking-wider mt-1">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 py-16">
        <h2 className="font-heading text-3xl font-bold text-center mb-12">
          How It Works
        </h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            {
              step: "01",
              title: "Predict Scores",
              desc: "Enter your predicted score for every group stage match. The standings update in real-time.",
            },
            {
              step: "02",
              title: "Build Your Bracket",
              desc: "Pick winners through every knockout round from the Round of 32 to the Final.",
            },
            {
              step: "03",
              title: "Share & Compare",
              desc: "Share your bracket with friends and see how your picks stack up against AI simulations.",
            },
          ].map((feature) => (
            <div
              key={feature.step}
              className="bg-white rounded-xl p-6 shadow-sm border border-gray-100 hover:shadow-md transition-shadow"
            >
              <div className="text-gold font-heading text-4xl font-bold mb-3">
                {feature.step}
              </div>
              <h3 className="font-heading text-xl font-bold mb-2">
                {feature.title}
              </h3>
              <p className="text-slate">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-navy text-gray-400 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm">
          <p>FIFA World Cup 2026 Predictor &middot; Built for fun, not affiliated with FIFA.</p>
        </div>
      </footer>
    </div>
  );
}
