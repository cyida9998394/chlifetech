// 公司資訊：政策頁面和「聯絡我們」共用，改這裡三個頁面會一起更新
// 空字串的欄位，頁面上會顯示黃色的「請填寫」提醒，上線前請全部填好
export const COMPANY = {
  name: "承禾生活科技有限公司",
  brand: "CH LIFE TECH 承禾生活科技",
  // 統一編號，例如 "12345678"
  taxId: "",
  // 客服信箱，例如 "service@chlifetech.com.tw"
  email: "",
  // 客服電話，例如 "02-1234-5678"
  phone: "",
  // 客服時間，例如 "週一至週五 10:00–18:00（國定假日除外）"
  serviceHours: "",
  // 公司地址
  address: "",
  // 收到退貨、確認無誤後幾個工作天內退款
  refundDays: 14,
};

// 門市自取：結帳頁、訂單上會顯示
export const PICKUP_STORE = {
  // 自取地點的地址
  address: "",
  // 可以取貨的時間，例如 "週一至週五 10:00–18:00"
  hours: "",
  // 取貨提醒
  note: "我們備好商品後會通知您，請攜帶訂單編號前來取貨。",
};

// 銀行轉帳：下單後顯示給客人
export const BANK_ACCOUNT = {
  // 銀行名稱，例如 "國泰世華銀行 台北分行"
  bankName: "",
  // 銀行代碼，例如 "013"
  bankCode: "",
  // 帳號
  accountNo: "",
  // 戶名
  accountName: "",
  // 下單後幾天內要完成轉帳
  payWithinDays: 3,
};

// 政策內容最後修改的日期，修改政策文字時記得一起更新
export const POLICY_UPDATED_AT = "2026 年 12 月 11 日";

export const POLICY_PAGES = [
  { label: "退換貨政策", href: "/returns" },
  { label: "隱私權政策", href: "/privacy" },
  { label: "聯絡我們", href: "/contact" },
];
