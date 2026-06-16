import { BookOpen, Briefcase, Users, Repeat, Gift, AlertTriangle, Wallet, TrendingUp } from "lucide-react";

const sections = [
  {
    icon: Briefcase,
    title: "1. Our Core Business Model: The B2B Arbitrage",
    body: (
      <>
        <p>
          Global e-commerce giants like <strong className="text-foreground">Amazon, Walmart, Shein, Temu, and Alibaba</strong> operate on massive scales.
          When these giants transition to new seasonal stock or clear out "broken lot" inventories, they prioritize speed over individual profit margins.
        </p>
        <p>
          <strong className="text-foreground">Bstock.space</strong> intervenes at this critical stage. We utilize our institutional liquidity to acquire these
          premium surplus stocks at significantly discounted rates. Our platform then digitally facilitates the redistribution of these goods to a network of
          thousands of smaller retail stores worldwide.
        </p>
      </>
    ),
  },
  {
    icon: Users,
    title: "2. The Role of the Merchant Partner (You)",
    body: (
      <>
        <p>
          As a Merchant Partner, you act as a digital catalyst in this supply chain. By activating a <strong className="text-foreground">Merchant Tier</strong>,
          you provide the necessary working capital to finalize these high-speed deals.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong className="text-foreground">The Process:</strong> Your capital is used to "grab" and confirm wholesale orders.</li>
          <li><strong className="text-foreground">The Result:</strong> Once the deal is processed and the goods are moved to the secondary buyer, the profit margin is shared between the platform and you, the investor.</li>
        </ul>
      </>
    ),
  },
  {
    icon: Repeat,
    title: "3. The 20-Order Fulfillment Cycle",
    body: (
      <>
        <p>
          To maintain the integrity of our global supply chain, our system operates on a <strong className="text-foreground">20-Order Cycle</strong>.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Every merchant tier requires the completion of exactly 20 orders to finalize a deal sequence.</li>
          <li><strong className="text-foreground">Why 20?</strong> Our contracts with international wholesalers require a specific volume to be cleared. If a user fails to complete the cycle, it disrupts the entire logistics chain, potentially causing delays and losses.</li>
          <li>Once the 20th order is confirmed, your initial capital plus your guaranteed fixed-percentage profit is released to your dashboard for withdrawal.</li>
        </ul>
      </>
    ),
  },
  {
    icon: Gift,
    title: "4. Exclusive Advantage: The Mystery Box",
    body: (
      <>
        <p>
          During your 20-order cycle, the system may randomly allot a <strong className="text-foreground">Merchant Mystery Box</strong>.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong className="text-foreground">What it is:</strong> These are high-demand, high-value premium stock lots.</li>
          <li><strong className="text-foreground">The Benefit:</strong> Grabbing a Mystery Box can significantly boost your earnings, often <strong className="text-foreground">doubling</strong> your projected profit for that specific cycle.</li>
          <li><strong className="text-foreground">Note:</strong> Mystery Boxes are distributed based on real-time stock availability and merchant performance. They are a "plus point" designed to reward active participation in the network.</li>
        </ul>
      </>
    ),
  },
  {
    icon: AlertTriangle,
    title: "5. Critical Operational Rules",
    body: (
      <>
        <p>To ensure a smooth flow of goods and protect our market reputation, all partners must adhere to the following:</p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong className="text-foreground">The 72-Hour Rule:</strong> Once an order is grabbed, it must be processed within <strong className="text-foreground">72 hours</strong>. Failure to complete the cycle within this window results in a system reset, as stagnant orders cause financial damage to our wholesale partners.</li>
          <li><strong className="text-foreground">Extensions:</strong> If you face a genuine technical emergency, you must contact <strong className="text-foreground">Partner Support</strong> immediately. Legitimate cases may be granted a temporary extension to save the account status.</li>
        </ul>
      </>
    ),
  },
  {
    icon: Wallet,
    title: "6. Payouts & Deposits",
    body: (
      <ul className="list-disc pl-5 space-y-1">
        <li><strong className="text-foreground">Security First:</strong> We utilize high-speed digital financial channels to ensure funds are handled securely.</li>
        <li><strong className="text-foreground">Processing Time:</strong> Both deposits and withdrawal requests are processed within a <strong className="text-foreground">24-hour window</strong>. Due to high global traffic and manual verification by our Finance Department, we ask all partners to allow the full 24 hours for the transaction to reflect in their wallets.</li>
      </ul>
    ),
  },
  {
    icon: TrendingUp,
    title: "7. Scaling Your Business",
    body: (
      <p>
        After completing a cycle and withdrawing your earnings, you are free to re-apply for the same tier or upgrade to a higher{" "}
        <strong className="text-foreground">Merchant Tier</strong> to unlock deeper liquidity pools and higher fixed-profit percentages.
      </p>
    ),
  },
];

export default function HowItWorks() {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
        <BookOpen className="w-5 h-5 text-primary" />
        How It Works
      </h2>

      <div className="glass-card p-6 space-y-3">
        <h3 className="text-lg font-bold text-foreground">The Bstock Global Logistics Ecosystem</h3>
        <p className="text-sm text-muted-foreground">
          Welcome to <strong className="text-foreground">Bstock.space</strong>, a premier decentralized platform bridging the gap between global retail giants
          and emerging secondary markets. We specialize in <strong className="text-foreground">B2B inventory optimization</strong>, turning surplus retail stock
          into high-yield opportunities for our global merchant partners.
        </p>
      </div>

      <div className="space-y-4">
        {sections.map((s) => (
          <div key={s.title} className="glass-card-hover p-5 flex gap-4">
            <div className="w-12 h-12 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
              <s.icon className="w-6 h-6 text-primary" />
            </div>
            <div className="space-y-2">
              <h4 className="font-bold text-foreground">{s.title}</h4>
              <div className="text-sm text-muted-foreground space-y-2">{s.body}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="glass-card p-6 text-center">
        <p className="text-sm text-foreground font-medium">
          Join Bstock.space today—where global inventory meets smart capital.
        </p>
      </div>
    </div>
  );
}
