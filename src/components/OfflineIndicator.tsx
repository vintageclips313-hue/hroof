import { WifiOff } from 'lucide-react';

interface OfflineIndicatorProps {
  visible: boolean;
}

export function OfflineIndicator({ visible }: OfflineIndicatorProps) {
  if (!visible) return null;

  return (
    <div className="offline-pill-banner" role="status" aria-live="polite">
      <WifiOff size={14} strokeWidth={2.3} />
      <span>وضع عدم الاتصال — يعمل التطبيق بالنسخة المحفوظة</span>
    </div>
  );
}
