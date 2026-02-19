import { useEffect } from 'react';

// Simple AdSense banner component.
// Replace `dataAdClient` and `dataAdSlot` with your real IDs (use test IDs in development).
export default function BannerAd({ dataAdClient = 'ca-pub-0000000000000000', dataAdSlot = '0000000000', style = { display: 'block' } }) {
  useEffect(() => {
    // Only try to render if user hasn't explicitly denied ads
    try {
      const consent = localStorage.getItem('ad_consent');
      if (consent === 'denied') return;
      // push ad (AdSense)
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (e) {
      // ignore errors during development
    }
  }, []);

  return (
    // The `ins` element is required by AdSense. Make sure the AdSense script is included in index.html.
    <ins
      className="adsbygoogle"
      style={style}
      data-ad-client={dataAdClient}
      data-ad-slot={dataAdSlot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  );
}

