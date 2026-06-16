import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  Bell,
  ArrowDownToLine,
  ArrowUpFromLine,
  TrendingUp,
  History,
  Smartphone,
  HeadphonesIcon,
  Zap,
  Star,
  Check,
  ChevronDown,
  Wallet,
  Activity,
  Award,
  Sparkles,
  Mail,
  MapPin,
  Phone,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
} from "lucide-react";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6 } },
} as const;

function Section({
  id,
  children,
  className = "",
}: {
  id?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      className={`relative py-20 md:py-28 px-4 md:px-8 ${className}`}
    >
      <div className="max-w-7xl mx-auto">{children}</div>
    </section>
  );
}

function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) {
        const start = performance.now();
        const dur = 1800;
        const tick = (t: number) => {
          const p = Math.min((t - start) / dur, 1);
          setVal(Math.floor(to * (1 - Math.pow(1 - p, 3))));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
        obs.disconnect();
      }
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, [to]);
  return (
    <span ref={ref}>
      {val.toLocaleString()}
      {suffix}
    </span>
  );
}

const marketplaces = [
  {
    name: "Amazon",
    color: "from-amber-500 to-orange-600",
    src: "/amazon-logo.png",
    alt: "Amazon",
  },
  {
    name: "Walmart",
    color: "from-blue-500 to-blue-700",
    src: "/walmart-logo.png",
    alt: "Walmart",
  },
  {
    name: "Temu",
    color: "from-orange-500 to-red-600",
    src: "/temu-logo.png",
    alt: "Temu",
  },
  {
    name: "Shein",
    color: "from-gray-700 to-gray-900",
    src: "/shein-logo.png",
    alt: "Shein",
  },
  {
    name: "AliExpress",
    color: "from-red-500 to-rose-700",
    src: "aliexpress-logo.png",
    alt: "AliExpress",
  },
  {
    name: "Alibaba",
    color: "from-orange-600 to-amber-700",
    src: "alibaba-logo.png",
    alt: "Alibaba",
  },
];

const steps = [
  {
    n: 1,
    t: "Register Your Account",
    d: "Create your secure account in under a minute.",
  },
  {
    n: 2,
    t: "Activate Your Tier",
    d: "Choose a tier matching your investment capital.",
  },
  {
    n: 3,
    t: "Complete Assigned Tasks",
    d: "Process marketplace orders inside the 72-hour cycle.",
  },
  {
    n: 4,
    t: "Earn Rewards",
    d: "Receive profit distributions across your cycle.",
  },
  {
    n: 5,
    t: "Request Withdrawal",
    d: "Withdraw earnings to your verified BEP-20 wallet.",
  },
];

const tiers = [
  {
    name: "Bronze",
    market: "Shein",
    cap: "$20 – $299",
    profit: "2%",
    color: "from-amber-700 to-amber-900",
  },
  {
    name: "Silver",
    market: "Temu",
    cap: "$300 – $599",
    profit: "3.5%",
    color: "from-slate-400 to-slate-600",
  },
  {
    name: "Gold",
    market: "Walmart",
    cap: "$600 – $999",
    profit: "5%",
    color: "from-yellow-500 to-amber-600",
  },
  {
    name: "Platinum",
    market: "Amazon",
    cap: "$1,000 – $4,999",
    profit: "15%",
    color: "from-violet-400 to-purple-600",
    featured: true,
  },
  {
    name: "Diamond",
    market: "AliExpress",
    cap: "$5,000 – $14,999",
    profit: "28%",
    color: "from-cyan-400 to-blue-600",
  },
  {
    name: "Black",
    market: "Alibaba",
    cap: "$15,000+",
    profit: "45%",
    color: "from-zinc-700 to-black",
  },
];

const features = [
  {
    i: ShieldCheck,
    t: "Secure User Accounts",
    d: "Encrypted auth & role-based protection.",
  },
  {
    i: Bell,
    t: "Real-Time Notifications",
    d: "Instant updates on every event.",
  },
  {
    i: ArrowDownToLine,
    t: "Deposit Verification",
    d: "Manual BEP-20 confirmation by admins.",
  },
  {
    i: ArrowUpFromLine,
    t: "Withdrawal Management",
    d: "Track every payout request end-to-end.",
  },
  {
    i: TrendingUp,
    t: "Tier Upgrade System",
    d: "Scale your earnings as you grow.",
  },
  {
    i: History,
    t: "Activity History",
    d: "Full audit trail for every transaction.",
  },
  {
    i: Smartphone,
    t: "Mobile Friendly",
    d: "Optimized for every screen size.",
  },
  {
    i: HeadphonesIcon,
    t: "24/7 Support",
    d: "Live chat support whenever you need it.",
  },
];

const testimonials = [
  {
    name: "Sarah Chen",
    role: "Platinum Member",
    text: "Withdrawals are seamless and the tier system actually delivers.",
  },
  {
    name: "Marcus Hill",
    role: "Diamond Member",
    text: "The cleanest task platform I've used. Profits arrive exactly as promised.",
  },
  {
    name: "Aisha Khan",
    role: "Gold Member",
    text: "Support replied within minutes. Real humans, real answers.",
  },
  {
    name: "David Park",
    role: "Black Member",
    text: "Premium experience start to finish. Worth every dollar invested.",
  },
  {
    name: "Elena Rossi",
    role: "Silver Member",
    text: "Started small, scaled fast. The platform makes upgrading effortless.",
  },
  {
    name: "James Owusu",
    role: "Platinum Member",
    text: "Clear cycles, predictable profits, zero hidden surprises.",
  },
];

const faqs = [
  {
    q: "How do I register?",
    a: "Click Sign Up, enter your email & password, and verify your account in seconds.",
  },
  {
    q: "How do tier activations work?",
    a: "Select a tier matching your capital, deposit, and an admin will approve activation.",
  },
  {
    q: "How are deposits processed?",
    a: "We accept BEP-20 USDT. Once your transaction confirms, admins manually verify and credit your balance.",
  },
  {
    q: "When can I withdraw?",
    a: "Withdrawals unlock at the end of each 20-order cycle and are paid to your registered wallet.",
  },
  {
    q: "What if I miss the 72-hour window?",
    a: "Cycles auto-expire if tasks aren't completed in time. Always finish on schedule to protect your balance.",
  },
  {
    q: "How do I contact support?",
    a: "Use the live chat widget or the Support page — we respond 24/7.",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-hidden">
      {/* Ambient background */}
      <div className="fixed inset-0 -z-10 pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-primary/20 rounded-full blur-[140px]" />
        <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-gold/10 rounded-full blur-[140px]" />
      </div>

      {/* Header */}
      <header className="fixed top-0 left-0 right-0 z-40 backdrop-blur-xl bg-background/70 border-b border-glass-border">
        <div className="max-w-7xl mx-auto px-4 md:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Zap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold">
              Bstock<span className="text-primary">.space</span>
            </span>
          </Link>
          <nav className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <a href="#home" className="hover:text-foreground transition">
              Home
            </a>
            <a href="#tiers" className="hover:text-foreground transition">
              Tiers
            </a>
            <a href="#how" className="hover:text-foreground transition">
              How It Works
            </a>
            <a href="#faq" className="hover:text-foreground transition">
              FAQ
            </a>
            <a href="#contact" className="hover:text-foreground transition">
              Contact
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              to="/auth"
              className="px-4 py-2 text-sm font-medium text-foreground/80 hover:text-foreground transition"
            >
              Login
            </Link>
            <Link to="/auth" className="neon-btn !py-2 !px-4 text-sm">
              Sign Up
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <Section id="home" className="!pt-16 md:!pt-24">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div initial="hidden" animate="show" variants={fadeUp}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/30 text-xs text-primary mb-6">
              <Sparkles className="w-3 h-3" /> Premium Marketplace Task Platform
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-6 glow-text">
              Earn Through{" "}
              <span className="bg-gradient-to-r from-primary to-gold bg-clip-text text-transparent">
                Marketplace
              </span>{" "}
              Task Completion
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-xl">
              Join thousands of users completing marketplace-based tasks through
              a secure platform with multiple earning tiers and real-time
              account management.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/auth" className="neon-btn">
                Create Account
              </Link>
              <Link
                to="/auth"
                className="px-6 py-3 rounded-lg border border-glass-border bg-glass-bg/60 backdrop-blur hover:border-primary/50 transition font-semibold"
              >
                Login
              </Link>
            </div>
            <div className="flex items-center gap-6 mt-10 text-xs text-muted-foreground">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-success" /> Bank-grade
                Security
              </div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-gold" /> Trusted by 50,000+
              </div>
            </div>
          </motion.div>

          {/* Dashboard mockup */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <div className="glass-card p-6 space-y-4 animate-float">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs text-muted-foreground">
                    User Balance
                  </div>
                  <div className="text-3xl font-bold text-gold glow-text-gold">
                    $12,847.50
                  </div>
                </div>
                <div className="px-3 py-1 rounded-full bg-gradient-to-r from-primary to-accent text-xs font-semibold">
                  Platinum Tier
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-background/50 border border-glass-border p-3">
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <ArrowDownToLine className="w-3 h-3" /> Deposits
                  </div>
                  <div className="text-lg font-bold">$8,500</div>
                </div>
                <div className="rounded-lg bg-background/50 border border-glass-border p-3">
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <ArrowUpFromLine className="w-3 h-3" /> Withdrawn
                  </div>
                  <div className="text-lg font-bold">$4,200</div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-2">
                  <span className="text-muted-foreground">Task Progress</span>
                  <span className="text-primary font-semibold">14 / 20</span>
                </div>
                <div className="h-2 rounded-full bg-secondary overflow-hidden">
                  <div className="h-full w-[70%] bg-gradient-to-r from-primary to-gold progress-glow" />
                </div>
              </div>
              <div className="flex items-center gap-3 pt-2 border-t border-glass-border">
                <Activity className="w-4 h-4 text-success" />
                <div className="text-xs text-muted-foreground">
                  Cycle active · 41h remaining
                </div>
              </div>
            </div>
            <div
              className="absolute -top-6 -right-4 glass-card p-3 hidden md:block animate-float"
              style={{ animationDelay: "0.5s" }}
            >
              <div className="flex items-center gap-2 text-xs">
                <Wallet className="w-4 h-4 text-gold" /> Payout sent
              </div>
            </div>
          </motion.div>
        </div>
      </Section>

      {/* Marketplaces */}
      <Section>
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={fadeUp}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Supported Marketplace Ecosystem
          </h2>
          <p className="text-muted-foreground">
            Process tasks across the world's largest e-commerce platforms.
          </p>
        </motion.div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {marketplaces.map((m, idx) => (
            <motion.div
              key={m.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.06 }}
              whileHover={{ y: -6, scale: 1.02 }}
              className="
      group relative overflow-hidden rounded-2xl border
      border-white/10 dark:border-white/10
      bg-white/70 dark:bg-white/5
      backdrop-blur-xl
      shadow-[0_8px_30px_rgb(0,0,0,0.08)]
      dark:shadow-[0_8px_30px_rgb(0,0,0,0.25)]
      p-6 flex flex-col items-center gap-4 cursor-default
      transition-all duration-300
      hover:border-white/20 hover:shadow-xl
    "
            >
              <div
                className={`
        relative flex h-16 w-16 items-center justify-center rounded-2xl
        bg-gradient-to-br bg-white
        ring-1 ring-white/20 shadow-lg
        transition-transform duration-300 group-hover:scale-110
      `}
              >
                <img
                  src={m.src}
                  alt={m.alt}
                  className="h-14 w-14 object-contain drop-shadow-sm"
                />
              </div>

              <div className="text-sm font-semibold text-slate-700 dark:text-slate-100 text-center">
                {m.name}
              </div>

              <div className="h-1 w-10 rounded-full bg-gradient-to-r from-transparent via-current to-transparent opacity-30" />
            </motion.div>
          ))}
        </div>
      </Section>

      {/* How it works */}
      <Section id="how">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={fadeUp}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-3">How It Works</h2>
          <p className="text-muted-foreground">
            From signup to payout in five simple steps.
          </p>
        </motion.div>
        <div className="grid md:grid-cols-2 lg:grid-cols-5 gap-4">
          {steps.map((s, idx) => (
            <motion.div
              key={s.n}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.08 }}
              className="glass-card-hover p-6 relative"
            >
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center font-bold mb-4">
                {s.n}
              </div>
              <div className="font-semibold mb-2">{s.t}</div>
              <div className="text-sm text-muted-foreground">{s.d}</div>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* Tiers */}
      <Section id="tiers">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={fadeUp}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Membership Tiers
          </h2>
          <p className="text-muted-foreground">
            Choose the tier that matches your investment capacity.
          </p>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {tiers.map((t, idx) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.06 }}
              className={`glass-card-hover p-6 relative ${t.featured ? "ring-2 ring-primary/50" : ""}`}
            >
              {t.featured && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-primary to-gold text-xs font-semibold">
                  Most Popular
                </div>
              )}
              <div
                className={`w-12 h-12 rounded-xl bg-gradient-to-br ${t.color} flex items-center justify-center font-bold text-white mb-4 shadow-lg`}
              >
                {t.name[0]}
              </div>
              <div className="text-xl font-bold">{t.name}</div>
              <div className="text-xs text-muted-foreground mb-4">
                Marketplace · {t.market}
              </div>
              <div className="text-3xl font-extrabold text-gold glow-text-gold mb-1">
                {t.profit}
              </div>
              <div className="text-xs text-muted-foreground mb-4">
                profit per cycle
              </div>
              <div className="text-sm border-t border-glass-border pt-4 mb-4">
                <div className="text-muted-foreground text-xs">
                  Capital range
                </div>
                <div className="font-semibold">{t.cap}</div>
              </div>
              <Link
                to="/auth"
                className="block text-center w-full neon-btn !py-2.5 text-sm"
              >
                Upgrade
              </Link>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* Features */}
      <Section>
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={fadeUp}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Built for Professionals
          </h2>
          <p className="text-muted-foreground">
            Everything you need to manage and grow your earnings.
          </p>
        </motion.div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {features.map((f, idx) => (
            <motion.div
              key={f.t}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.05 }}
              className="glass-card-hover p-5"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/15 border border-primary/30 flex items-center justify-center mb-3">
                <f.i className="w-5 h-5 text-primary" />
              </div>
              <div className="font-semibold mb-1">{f.t}</div>
              <div className="text-xs text-muted-foreground">{f.d}</div>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* Stats */}
      <Section>
        <div className="glass-card p-8 md:p-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
            {[
              { v: 52000, s: "+", l: "Active Members" },
              { v: 1280000, s: "+", l: "Tasks Completed" },
              { v: 18500, s: "+", l: "Withdrawals Processed" },
              { v: 99, s: "%", l: "Success Rate" },
            ].map((st) => (
              <div key={st.l}>
                <div className="text-3xl md:text-5xl font-extrabold bg-gradient-to-r from-primary to-gold bg-clip-text text-transparent">
                  <Counter to={st.v} suffix={st.s} />
                </div>
                <div className="text-xs md:text-sm text-muted-foreground mt-2">
                  {st.l}
                </div>
              </div>
            ))}
          </div>
        </div>
      </Section>

      {/* Testimonials */}
      <Section>
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={fadeUp}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Trusted by Members Worldwide
          </h2>
          <p className="text-muted-foreground">
            Real reviews from active members.
          </p>
        </motion.div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {testimonials.map((t, idx) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: idx * 0.06 }}
              className="glass-card-hover p-6"
            >
              <div className="flex gap-1 mb-3">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star key={i} className="w-4 h-4 fill-gold text-gold" />
                ))}
              </div>
              <p className="text-sm text-foreground/90 mb-4">"{t.text}"</p>
              <div className="flex items-center gap-3 pt-3 border-t border-glass-border">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center font-bold">
                  {t.name[0]}
                </div>
                <div>
                  <div className="text-sm font-semibold">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.role}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </Section>

      {/* FAQ */}
      <Section id="faq">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true }}
          variants={fadeUp}
          className="text-center mb-12"
        >
          <h2 className="text-3xl md:text-4xl font-bold mb-3">
            Frequently Asked Questions
          </h2>
          <p className="text-muted-foreground">
            Everything you need to know before getting started.
          </p>
        </motion.div>
        <div className="max-w-3xl mx-auto glass-card p-2 md:p-6">
          <Accordion type="single" collapsible className="w-full">
            {faqs.map((f, i) => (
              <AccordionItem
                key={i}
                value={`item-${i}`}
                className="border-glass-border"
              >
                <AccordionTrigger className="text-left px-4 hover:no-underline">
                  {f.q}
                </AccordionTrigger>
                <AccordionContent className="px-4 text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </Section>

      {/* Final CTA */}
      <Section>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative glass-card p-10 md:p-16 text-center overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-gold/20 pointer-events-none" />
          <div className="relative">
            <h2 className="text-3xl md:text-5xl font-extrabold mb-4 glow-text">
              Start Your Journey Today
            </h2>
            <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
              Create your account in minutes and access the complete marketplace
              task platform.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/auth" className="neon-btn-gold">
                Register Now
              </Link>
              <Link
                to="/auth"
                className="px-6 py-3 rounded-lg border border-glass-border bg-glass-bg/60 backdrop-blur hover:border-primary/50 transition font-semibold"
              >
                Login
              </Link>
            </div>
          </div>
        </motion.div>
      </Section>

      {/* Footer */}
      <footer id="contact" className="border-t border-glass-border mt-10">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-12 grid md:grid-cols-4 gap-8">
          <div>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                <Zap className="w-5 h-5 text-primary-foreground" />
              </div>
              <span className="text-lg font-bold">
                Bstock<span className="text-primary">.space</span>
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              Premium marketplace task platform with secure earnings and
              real-time management.
            </p>
          </div>
          <div>
            <div className="font-semibold mb-3">Quick Links</div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <a href="#home" className="hover:text-foreground">
                  Home
                </a>
              </li>
              <li>
                <a href="#tiers" className="hover:text-foreground">
                  Tiers
                </a>
              </li>
              <li>
                <a href="#how" className="hover:text-foreground">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-foreground">
                  FAQ
                </a>
              </li>
            </ul>
          </div>
          <div>
            <div className="font-semibold mb-3">Contact</div>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <Mail className="w-4 h-4" /> support@bstock.space
              </li>
              <li className="flex items-center gap-2">
                <Phone className="w-4 h-4" /> 24/7 Live Chat
              </li>
              <li className="flex items-center gap-2">
                <MapPin className="w-4 h-4" /> Global Operations
              </li>
            </ul>
          </div>
          <div>
            <div className="font-semibold mb-3">Get Started</div>
            <Link
              to="/auth"
              className="neon-btn !py-2 !px-4 text-sm inline-block mb-4"
            >
              Sign Up Now
            </Link>
            {/*   <div className="flex gap-3">
              {[Facebook, Twitter, Instagram, Linkedin].map((I, i) => (
                <a
                  key={i}
                  href="#"
                  className="w-9 h-9 rounded-lg border border-glass-border flex items-center justify-center hover:border-primary/50 hover:text-primary transition"
                >
                  <I className="w-4 h-4" />
                </a>
              ))}
            </div> */}
          </div>
        </div>
        <div className="border-t border-glass-border py-6 text-center text-xs text-muted-foreground">
          © {new Date().getFullYear()} Bstock.space. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
