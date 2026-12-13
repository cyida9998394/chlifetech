// 換頁時內容淡入（每次切換頁面都會重新掛載這一層）；只動 opacity，很短，不影響操作
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="m-page">{children}</div>;
}
