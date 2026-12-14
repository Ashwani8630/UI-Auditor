export interface SampleUiPreset {
  id: string;
  name: string;
  subtitle: string;
  filename: string;
  svgMarkup: string;
  width: number;
  height: number;
}

export const SAMPLE_UI_PRESETS: readonly SampleUiPreset[] = [
  {
    id: "saas-pricing",
    name: "SaaS Pricing Card",
    subtitle: "Low contrast copy & tiny text",
    filename: "sample-saas-pricing.png",
    width: 1200,
    height: 760,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <rect width="1200" height="760" fill="#f8fafc"/>
  <rect x="60" y="36" width="1080" height="64" rx="12" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="92" y="74" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#94a3b8">CloudMetric</text>
  <text x="740" y="73" font-family="Arial, sans-serif" font-size="12" fill="#cbd5e1">Features   Docs   Blog   Pricing</text>
  <rect x="1010" y="52" width="104" height="32" rx="6" fill="#bfdbfe"/>
  <text x="1062" y="72" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" fill="#ffffff">Sign up</text>

  <text x="600" y="156" text-anchor="middle" font-family="Arial, sans-serif" font-size="34" font-weight="700" fill="#334155">Simple, transparent pricing</text>
  <text x="600" y="186" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#cbd5e1">Start free and scale with your team as usage grows across environments.</text>

  <rect x="120" y="230" width="300" height="450" rx="14" fill="#ffffff" stroke="#f1f5f9"/>
  <text x="150" y="274" font-family="Arial, sans-serif" font-size="16" font-weight="600" fill="#64748b">Starter</text>
  <text x="150" y="324" font-family="Arial, sans-serif" font-size="38" font-weight="700" fill="#1e293b">$12</text>
  <text x="222" y="324" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">/month billed annually</text>
  <text x="150" y="370" font-family="Arial, sans-serif" font-size="11" fill="#94a3b8">Up to 3 team members</text>
  <text x="150" y="394" font-family="Arial, sans-serif" font-size="11" fill="#94a3b8">10,000 monthly events</text>
  <text x="150" y="418" font-family="Arial, sans-serif" font-size="11" fill="#94a3b8">7-day retention window</text>
  <rect x="150" y="610" width="240" height="34" rx="6" fill="#f1f5f9"/>
  <text x="270" y="631" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#cbd5e1">Click here</text>

  <rect x="450" y="216" width="300" height="476" rx="14" fill="#0f172a"/>
  <rect x="640" y="236" width="88" height="22" rx="11" fill="#334155"/>
  <text x="684" y="250" text-anchor="middle" font-family="Arial, sans-serif" font-size="9" fill="#64748b">POPULAR</text>
  <text x="480" y="274" font-family="Arial, sans-serif" font-size="16" font-weight="600" fill="#94a3b8">Pro Growth</text>
  <text x="480" y="324" font-family="Arial, sans-serif" font-size="38" font-weight="700" fill="#ffffff">$49</text>
  <text x="556" y="324" font-family="Arial, sans-serif" font-size="10" fill="#475569">/month</text>
  <text x="480" y="372" font-family="Arial, sans-serif" font-size="11" fill="#475569">Unlimited team seats and SSO</text>
  <text x="480" y="396" font-family="Arial, sans-serif" font-size="11" fill="#475569">1M monthly tracked events</text>
  <text x="480" y="420" font-family="Arial, sans-serif" font-size="11" fill="#475569">Priority email support</text>
  <rect x="480" y="616" width="240" height="36" rx="8" fill="#2563eb"/>
  <text x="600" y="638" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" font-weight="600" fill="#60a5fa">Get Started</text>

  <rect x="780" y="230" width="300" height="450" rx="14" fill="#ffffff" stroke="#f1f5f9"/>
  <text x="810" y="274" font-family="Arial, sans-serif" font-size="16" font-weight="600" fill="#64748b">Enterprise</text>
  <text x="810" y="324" font-family="Arial, sans-serif" font-size="32" font-weight="700" fill="#1e293b">Custom</text>
  <text x="810" y="370" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">Dedicated cluster, SLA, and custom</text>
  <text x="810" y="388" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">security review for large orgs.</text>
  <rect x="810" y="610" width="240" height="34" rx="6" fill="#e2e8f0"/>
  <text x="930" y="631" text-anchor="middle" font-family="Arial, sans-serif" font-size="11" fill="#94a3b8">Learn more</text>
</svg>`,
  },
  {
    id: "checkout-form",
    name: "Checkout Form",
    subtitle: "Missing labels & weak error cues",
    filename: "sample-checkout-form.png",
    width: 1200,
    height: 760,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <rect width="1200" height="760" fill="#f1f5f9"/>
  <rect x="250" y="70" width="700" height="620" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="300" y="130" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="#0f172a">Complete Payment</text>
  <text x="300" y="156" font-family="Arial, sans-serif" font-size="12" fill="#94a3b8">Enter your billing details below</text>

  <rect x="300" y="192" width="600" height="44" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
  <text x="318" y="219" font-family="Arial, sans-serif" font-size="13" fill="#cbd5e1">Full name *</text>

  <rect x="300" y="256" width="600" height="44" rx="8" fill="#ffffff" stroke="#ef4444" stroke-width="2"/>
  <text x="318" y="283" font-family="Arial, sans-serif" font-size="13" fill="#94a3b8">john@example</text>

  <rect x="300" y="320" width="380" height="44" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
  <text x="318" y="347" font-family="Arial, sans-serif" font-size="13" fill="#cbd5e1">Card number</text>

  <rect x="700" y="320" width="94" height="44" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
  <text x="716" y="347" font-family="Arial, sans-serif" font-size="13" fill="#cbd5e1">MM/YY</text>

  <rect x="806" y="320" width="94" height="44" rx="8" fill="#ffffff" stroke="#cbd5e1"/>
  <text x="822" y="347" font-family="Arial, sans-serif" font-size="13" fill="#cbd5e1">CVC</text>

  <rect x="300" y="392" width="12" height="12" rx="2" fill="#ffffff" stroke="#cbd5e1"/>
  <text x="322" y="402" font-family="Arial, sans-serif" font-size="10" fill="#94a3b8">I agree to terms, auto-renewal, and privacy policy</text>

  <rect x="300" y="438" width="600" height="110" rx="10" fill="#f8fafc"/>
  <text x="320" y="472" font-family="Arial, sans-serif" font-size="13" fill="#64748b">Annual Pro Subscription</text>
  <text x="880" y="472" text-anchor="end" font-family="Arial, sans-serif" font-size="13" fill="#64748b">$149.00</text>
  <text x="320" y="518" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#0f172a">Total due today</text>
  <text x="880" y="518" text-anchor="end" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#0f172a">$149.00</text>

  <rect x="300" y="582" width="600" height="48" rx="8" fill="#93c5fd"/>
  <text x="600" y="611" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="600" fill="#ffffff">Pay $149.00</text>
  <text x="600" y="655" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">Payments processed securely • Cancel anytime</text>
</svg>`,
  },
  {
    id: "analytics-header",
    name: "Analytics Dashboard",
    subtitle: "Cluttered layout & illegible KPIs",
    filename: "sample-analytics-dashboard.png",
    width: 1200,
    height: 760,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <rect width="1200" height="760" fill="#f8fafc"/>
  <rect x="0" y="0" width="1200" height="56" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="24" y="33" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#334155">PulseBI</text>
  <text x="120" y="33" font-family="Arial, sans-serif" font-size="11" fill="#94a3b8">Overview  Events  Funnels  Cohorts  Retention  Revenue  Exports  Team  Billing  API</text>
  <rect x="940" y="14" width="160" height="28" rx="4" fill="#f1f5f9"/>
  <text x="952" y="32" font-family="Arial, sans-serif" font-size="11" fill="#cbd5e1">Search metrics...</text>
  <circle cx="1130" cy="28" r="10" fill="#e2e8f0"/>
  <circle cx="1162" cy="28" r="10" fill="#e2e8f0"/>

  <rect x="32" y="88" width="268" height="128" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="48" y="116" font-family="Arial, sans-serif" font-size="11" fill="#cbd5e1">ACTIVE USERS</text>
  <text x="48" y="162" font-family="Arial, sans-serif" font-size="32" font-weight="700" fill="#67e8f9">48,210</text>
  <text x="48" y="192" font-family="Arial, sans-serif" font-size="10" fill="#86efac">+14.2% vs last month</text>

  <rect x="320" y="88" width="268" height="128" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="336" y="116" font-family="Arial, sans-serif" font-size="11" fill="#cbd5e1">CONVERSION RATE</text>
  <text x="336" y="162" font-family="Arial, sans-serif" font-size="32" font-weight="700" fill="#a5b4fc">3.42%</text>
  <text x="336" y="192" font-family="Arial, sans-serif" font-size="10" fill="#fca5a5">-0.8% vs last month</text>

  <rect x="608" y="88" width="268" height="128" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="624" y="116" font-family="Arial, sans-serif" font-size="11" fill="#cbd5e1">AVG LATENCY</text>
  <text x="624" y="162" font-family="Arial, sans-serif" font-size="32" font-weight="700" fill="#94a3b8">242ms</text>
  <text x="624" y="192" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">p95 target &lt; 300ms</text>

  <rect x="896" y="88" width="272" height="128" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="912" y="116" font-family="Arial, sans-serif" font-size="11" fill="#cbd5e1">ERROR BUDGET</text>
  <text x="912" y="162" font-family="Arial, sans-serif" font-size="32" font-weight="700" fill="#fde047">99.1%</text>
  <text x="912" y="192" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">Healthy</text>

  <rect x="32" y="246" width="1136" height="470" rx="12" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="56" y="286" font-family="Arial, sans-serif" font-size="16" font-weight="600" fill="#334155">Recent Traffic Segments</text>
  <rect x="980" y="266" width="80" height="26" rx="4" fill="#f1f5f9"/>
  <text x="1020" y="283" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">Export</text>
  <rect x="1070" y="266" width="76" height="26" rx="4" fill="#dbeafe"/>
  <text x="1108" y="283" text-anchor="middle" font-family="Arial, sans-serif" font-size="10" fill="#ffffff">Filter</text>

  <line x1="56" y1="316" x2="1144" y2="316" stroke="#f1f5f9"/>
  <text x="56" y="348" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">SEGMENT</text>
  <text x="340" y="348" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">USERS</text>
  <text x="560" y="348" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">BOUNCE</text>
  <text x="780" y="348" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">STATUS</text>
  <text x="1020" y="348" font-family="Arial, sans-serif" font-size="10" fill="#cbd5e1">ACTION</text>

  <text x="56" y="394" font-family="Arial, sans-serif" font-size="12" fill="#64748b">Organic Search (US-East Desktop)</text>
  <text x="340" y="394" font-family="Arial, sans-serif" font-size="12" fill="#94a3b8">21,490</text>
  <text x="560" y="394" font-family="Arial, sans-serif" font-size="12" fill="#94a3b8">28.4%</text>
  <circle cx="792" cy="390" r="6" fill="#22c55e"/>
  <text x="1020" y="394" font-family="Arial, sans-serif" font-size="11" fill="#93c5fd">View</text>

  <text x="56" y="446" font-family="Arial, sans-serif" font-size="12" fill="#64748b">Paid Social Campaign Q4 Retargeting</text>
  <text x="340" y="446" font-family="Arial, sans-serif" font-size="12" fill="#94a3b8">14,082</text>
  <text x="560" y="446" font-family="Arial, sans-serif" font-size="12" fill="#94a3b8">61.9%</text>
  <circle cx="792" cy="442" r="6" fill="#ef4444"/>
  <text x="1020" y="446" font-family="Arial, sans-serif" font-size="11" fill="#93c5fd">View</text>
</svg>`,
  },
];

export function svgToDataUrl(svgMarkup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
}

export async function renderSampleToPngFile(
  sample: SampleUiPreset,
): Promise<File> {
  const svgUrl = svgToDataUrl(sample.svgMarkup);

  const img = new Image();
  img.decoding = "async";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () =>
      reject(new Error(`Failed to render sample "${sample.name}"`));
    img.src = svgUrl;
  });

  const canvas = document.createElement("canvas");
  canvas.width = sample.width;
  canvas.height = sample.height;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context is unavailable in this browser.");
  }

  ctx.drawImage(img, 0, 0, sample.width, sample.height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) {
          resolve(result);
        } else {
          reject(new Error("Could not encode sample screenshot to PNG."));
        }
      },
      "image/png",
      0.95,
    );
  });

  return new File([blob], sample.filename, { type: "image/png" });
}
