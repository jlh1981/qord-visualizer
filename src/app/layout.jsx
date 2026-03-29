import './globals.css';

export const metadata = {
  title: 'Qord Visualizer',
  description: 'An interactive visualizer built on Qord Protocol log data.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
