// 網站資訊的型別（前台、後台、伺服器共用）
export type SiteInfo = {
  company: {
    name: string;
    brand: string;
    taxId: string;
    email: string;
    phone: string;
    serviceHours: string;
    address: string;
    refundDays: number;
  };
  bank: { bankName: string; bankCode: string; accountNo: string; accountName: string; payWithinDays: number };
  pickup: { address: string; hours: string; note: string };
};

export type BankInfo = SiteInfo["bank"];
