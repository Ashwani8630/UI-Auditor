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
    name: "SaaS Pricing Page",
    subtitle: "Low-contrast tier copy & small labels",
    filename: "sample-saas-pricing.png",
    width: 1200,
    height: 760,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <rect width="1200" height="760" fill="#fafafa"/>
  <rect x="0" y="0" width="1200" height="58" fill="#ffffff"/>
  <line x1="0" y1="58" x2="1200" y2="58" stroke="#e4e4e7"/>
  <rect x="40" y="17" width="24" height="24" rx="6" fill="#18181b"/>
  <text x="74" y="34" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="600" fill="#71717a">MetricFlow</text>
  <text x="720" y="33" font-family="system-ui, -apple-system, sans-serif" font-size="12" fill="#d4d4d8">Product    Changelog    Docs    Pricing</text>
  <rect x="1064" y="14" width="96" height="30" rx="6" fill="#bfdbfe"/>
  <text x="1112" y="33" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="500" fill="#ffffff">Sign up</text>

  <text x="600" y="130" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="32" font-weight="700" fill="#18181b">Plans built for product teams</text>
  <text x="600" y="158" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#d4d4d8">Start free on hobby projects and upgrade only when your monthly event volume grows.</text>

  <rect x="108" y="206" width="312" height="474" rx="12" fill="#ffffff" stroke="#e4e4e7"/>
  <text x="136" y="246" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#52525b">Starter</text>
  <text x="136" y="294" font-family="system-ui, -apple-system, sans-serif" font-size="36" font-weight="700" fill="#09090b">$12</text>
  <text x="205" y="294" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">/month billed yearly</text>
  <line x1="136" y1="322" x2="392" y2="322" stroke="#f4f4f5"/>
  <text x="136" y="356" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#a1a1aa">Up to 3 workspace seats</text>
  <text x="136" y="382" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#a1a1aa">25,000 monthly tracked events</text>
  <text x="136" y="408" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#a1a1aa">7-day audit log retention</text>
  <rect x="136" y="618" width="256" height="34" rx="6" fill="#f4f4f5"/>
  <text x="264" y="639" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#d4d4d8">Click here</text>

  <rect x="444" y="192" width="312" height="502" rx="12" fill="#09090b"/>
  <rect x="652" y="216" width="76" height="20" rx="10" fill="#27272a"/>
  <text x="690" y="229" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="9" font-weight="600" fill="#71717a">POPULAR</text>
  <text x="472" y="246" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#a1a1aa">Pro Team</text>
  <text x="472" y="294" font-family="system-ui, -apple-system, sans-serif" font-size="36" font-weight="700" fill="#ffffff">$49</text>
  <text x="546" y="294" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#52525b">/month</text>
  <line x1="472" y1="322" x2="728" y2="322" stroke="#27272a"/>
  <text x="472" y="356" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#52525b">Unlimited team members &amp; SSO</text>
  <text x="472" y="382" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#52525b">1M monthly tracked events</text>
  <text x="472" y="408" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#52525b">90-day retention + Slack alerts</text>
  <rect x="472" y="624" width="256" height="36" rx="6" fill="#2563eb"/>
  <text x="600" y="646" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="12" font-weight="600" fill="#60a5fa">Get Started</text>

  <rect x="780" y="206" width="312" height="474" rx="12" fill="#ffffff" stroke="#e4e4e7"/>
  <text x="808" y="246" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#52525b">Enterprise</text>
  <text x="808" y="294" font-family="system-ui, -apple-system, sans-serif" font-size="32" font-weight="700" fill="#09090b">Custom</text>
  <line x1="808" y1="322" x2="1064" y2="322" stroke="#f4f4f5"/>
  <text x="808" y="356" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">Dedicated VPC deployment, custom SLA,</text>
  <text x="808" y="374" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">and SOC2 security review.</text>
  <rect x="808" y="618" width="256" height="34" rx="6" fill="#e4e4e7"/>
  <text x="936" y="639" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#a1a1aa">Learn more</text>
</svg>`,
  },
  {
    id: "checkout-form",
    name: "Checkout Payment Form",
    subtitle: "Placeholder-only inputs & color-only errors",
    filename: "sample-checkout-form.png",
    width: 1200,
    height: 760,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <rect width="1200" height="760" fill="#f4f4f5"/>
  <rect x="260" y="64" width="680" height="632" rx="12" fill="#ffffff" stroke="#e4e4e7"/>
  <text x="308" y="118" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" fill="#09090b">Complete Payment</text>
  <text x="308" y="142" font-family="system-ui, -apple-system, sans-serif" font-size="12" fill="#a1a1aa">Enter your card and billing details to activate your plan.</text>

  <rect x="308" y="178" width="584" height="42" rx="6" fill="#ffffff" stroke="#d4d4d8"/>
  <text x="324" y="203" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#d4d4d8">Full name *</text>

  <rect x="308" y="238" width="584" height="42" rx="6" fill="#ffffff" stroke="#ef4444" stroke-width="1.5"/>
  <text x="324" y="263" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#a1a1aa">ashwani@company</text>

  <rect x="308" y="298" width="372" height="42" rx="6" fill="#ffffff" stroke="#d4d4d8"/>
  <text x="324" y="323" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#d4d4d8">Card number</text>

  <rect x="692" y="298" width="94" height="42" rx="6" fill="#ffffff" stroke="#d4d4d8"/>
  <text x="708" y="323" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#d4d4d8">MM/YY</text>

  <rect x="798" y="298" width="94" height="42" rx="6" fill="#ffffff" stroke="#d4d4d8"/>
  <text x="814" y="323" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#d4d4d8">CVC</text>

  <rect x="308" y="366" width="12" height="12" rx="2" fill="#ffffff" stroke="#d4d4d8"/>
  <text x="328" y="376" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#a1a1aa">I agree to the auto-renewal terms and privacy policy</text>

  <rect x="308" y="410" width="584" height="114" rx="8" fill="#fafafa" stroke="#f4f4f5"/>
  <text x="328" y="446" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#71717a">Annual Pro Subscription</text>
  <text x="872" y="446" text-anchor="end" font-family="system-ui, -apple-system, sans-serif" font-size="13" fill="#71717a">$149.00</text>
  <line x1="328" y1="466" x2="872" y2="466" stroke="#e4e4e7"/>
  <text x="328" y="498" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#09090b">Total due today</text>
  <text x="872" y="498" text-anchor="end" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#09090b">$149.00</text>

  <rect x="308" y="556" width="584" height="44" rx="6" fill="#93c5fd"/>
  <text x="600" y="583" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="600" fill="#ffffff">Pay $149.00</text>
  <text x="600" y="630" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">Encrypted checkout · Cancel anytime</text>
</svg>`,
  },
  {
    id: "analytics-header",
    name: "Analytics Dashboard",
    subtitle: "Dense nav, pale KPIs & small icon targets",
    filename: "sample-analytics-dashboard.png",
    width: 1200,
    height: 760,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="760" viewBox="0 0 1200 760">
  <rect width="1200" height="760" fill="#fafafa"/>
  <rect x="0" y="0" width="1200" height="52" fill="#ffffff"/>
  <line x1="0" y1="52" x2="1200" y2="52" stroke="#e4e4e7"/>
  <text x="24" y="31" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="700" fill="#18181b">PulseBI</text>
  <text x="108" y="31" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#a1a1aa">Overview   Events   Funnels   Cohorts   Retention   Revenue   Exports   Team   Billing   API</text>
  <rect x="944" y="13" width="160" height="26" rx="5" fill="#f4f4f5"/>
  <text x="954" y="30" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#d4d4d8">Search metrics...</text>
  <circle cx="1132" cy="26" r="9" fill="#e4e4e7"/>
  <circle cx="1162" cy="26" r="9" fill="#e4e4e7"/>

  <rect x="28" y="80" width="272" height="122" rx="10" fill="#ffffff" stroke="#e4e4e7"/>
  <text x="46" y="108" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="600" fill="#d4d4d8">ACTIVE USERS</text>
  <text x="46" y="152" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" fill="#67e8f9">48,210</text>
  <text x="46" y="182" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#86efac">+14.2% vs last 30d</text>

  <rect x="318" y="80" width="272" height="122" rx="10" fill="#ffffff" stroke="#e4e4e7"/>
  <text x="336" y="108" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="600" fill="#d4d4d8">CONVERSION RATE</text>
  <text x="336" y="152" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" fill="#a5b4fc">3.42%</text>
  <text x="336" y="182" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#fca5a5">-0.8% vs last 30d</text>

  <rect x="608" y="80" width="272" height="122" rx="10" fill="#ffffff" stroke="#e4e4e7"/>
  <text x="626" y="108" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="600" fill="#d4d4d8">AVG LATENCY</text>
  <text x="626" y="152" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" fill="#a1a1aa">242ms</text>
  <text x="626" y="182" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">p95 target &lt; 300ms</text>

  <rect x="898" y="80" width="274" height="122" rx="10" fill="#ffffff" stroke="#e4e4e7"/>
  <text x="916" y="108" font-family="system-ui, -apple-system, sans-serif" font-size="10" font-weight="600" fill="#d4d4d8">ERROR BUDGET</text>
  <text x="916" y="152" font-family="system-ui, -apple-system, sans-serif" font-size="30" font-weight="700" fill="#fde047">99.1%</text>
  <text x="916" y="182" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">Healthy</text>

  <rect x="28" y="230" width="1144" height="486" rx="10" fill="#ffffff" stroke="#e4e4e7"/>
  <text x="52" y="268" font-family="system-ui, -apple-system, sans-serif" font-size="15" font-weight="600" fill="#18181b">Traffic Segments</text>
  <rect x="984" y="248" width="76" height="26" rx="5" fill="#f4f4f5"/>
  <text x="1022" y="265" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">Export</text>
  <rect x="1070" y="248" width="76" height="26" rx="5" fill="#dbeafe"/>
  <text x="1108" y="265" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#ffffff">Filter</text>

  <line x1="52" y1="296" x2="1148" y2="296" stroke="#f4f4f5"/>
  <text x="52" y="328" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">SEGMENT</text>
  <text x="360" y="328" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">USERS</text>
  <text x="580" y="328" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">BOUNCE</text>
  <text x="800" y="328" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">STATUS</text>
  <text x="1040" y="328" font-family="system-ui, -apple-system, sans-serif" font-size="10" fill="#d4d4d8">ACTION</text>

  <text x="52" y="372" font-family="system-ui, -apple-system, sans-serif" font-size="12" fill="#71717a">Organic Search (US-East Desktop)</text>
  <text x="360" y="372" font-family="system-ui, -apple-system, sans-serif" font-size="12" fill="#a1a1aa">21,490</text>
  <text x="580" y="372" font-family="system-ui, -apple-system, sans-serif" font-size="12" fill="#a1a1aa">28.4%</text>
  <circle cx="812" cy="368" r="5" fill="#22c55e"/>
  <text x="1040" y="372" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#93c5fd">View</text>

  <text x="52" y="422" font-family="system-ui, -apple-system, sans-serif" font-size="12" fill="#71717a">Paid Social Q4 Retargeting</text>
  <text x="360" y="422" font-family="system-ui, -apple-system, sans-serif" font-size="12" fill="#a1a1aa">14,082</text>
  <text x="580" y="422" font-family="system-ui, -apple-system, sans-serif" font-size="12" fill="#a1a1aa">61.9%</text>
  <circle cx="812" cy="418" r="5" fill="#ef4444"/>
  <text x="1040" y="422" font-family="system-ui, -apple-system, sans-serif" font-size="11" fill="#93c5fd">View</text>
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
