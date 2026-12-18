import Link from 'next/link';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="text-green-200 py-12 mt-auto bg-brand-green">
      <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div className="col-span-2 md:col-span-1">
          <p className="text-white font-extrabold text-xl mb-1">UloFind</p>
          <p className="text-green-200 text-xs mb-3">Find it. Verify it. Move in.</p>
          <p className="text-green-300/90 text-xs leading-relaxed">
            Verified student housing, campus shops &amp; town shops in Nsukka, Enugu State.
            Protected by Ada multimodal AI fraud detection.
          </p>
        </div>
        <div>
          <p className="text-white font-semibold mb-3">Browse</p>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/housing" className="hover:text-white transition-colors">
                Student Housing
              </Link>
            </li>
            <li>
              <Link href="/shops?category=campus-shop" className="hover:text-white transition-colors">
                UNN Campus Shops
              </Link>
            </li>
            <li>
              <Link href="/shops?category=town-shop" className="hover:text-white transition-colors">
                Nsukka Town Shops
              </Link>
            </li>
            <li>
              <Link href="/saved" className="hover:text-white transition-colors">
                Saved Shortlist
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-white font-semibold mb-3">Tools &amp; Agents</p>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/verify" className="hover:text-white transition-colors">
                Ada AI Fraud Check
              </Link>
            </li>
            <li>
              <Link href="/post" className="hover:text-white transition-colors">
                Post a Listing Free
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-white transition-colors">
                Admin Dashboard
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-white font-semibold mb-3">Support</p>
          <ul className="space-y-2 text-xs">
            <li>
              <a
                href="mailto:hello@ulofind.fintigen.com"
                className="hover:text-white transition-colors"
              >
                hello@ulofind.fintigen.com
              </a>
            </li>
            <li>
              <a
                href="https://engis.en.gov.ng"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                Enugu Land Registry (ENGIS) ↗
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="max-w-6xl mx-auto px-4 mt-8 pt-6 border-t border-white/10 text-center text-xs text-green-300/80">
        © {year} UloFind. Built for UNN students, landlords &amp; Nsukka businesses.
      </div>
    </footer>
  );
}
