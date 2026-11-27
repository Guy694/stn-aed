import "./globals.css";
import { Bai_Jamjuree } from 'next/font/google';
import VisitorCounterBadge from '@/components/VisitorCounterBadge';
import SessionIdleTimeout from '@/app/components/SessionIdleTimeout';

const baiJamjuree = Bai_Jamjuree({
  weight: ['400', '500', '600', '700'],
  subsets: ['thai', 'latin'],
  variable: '--font-bai',
  display: 'swap',
});

export const metadata = {
  title: 'ระบบติดตามจุดบริการสาธารณสุข จังหวัดสตูล',
  description: 'ระบบบริหารจัดการและแสดงจุดบริการเครื่อง Automated External Defibrillator (AED) จังหวัดสตูล',
  keywords: 'AED, สตูล, เครื่องกู้ชีพ, สาธารณสุข',
};

export default function RootLayout({ children }) {
  return (
    <html lang="th" className={`${baiJamjuree.variable} font-sans h-full`}>
      <body className="min-h-full flex flex-col bg-background text-foreground antialiased">
        <SessionIdleTimeout />
        {children}
        <VisitorCounterBadge />
      </body>
    </html>
  );
}
