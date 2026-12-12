"use client";

import { useState } from "react";
import { MAX_ADDRESS } from "@/lib/order-options";
import { TW_COUNTIES } from "@/lib/tw-districts";

// 把已存的地址字串拆回縣市、區域、其餘地址（例如「100 臺北市中正區忠孝東路一段1號」）；拆不出來就整串當成其餘地址
export function parseAddress(value: string) {
  const text = value.trim().replace(/^\d{3,6}\s*/, "").replace(/^台/, "臺");
  const county = TW_COUNTIES.find((c) => text.startsWith(c.name));
  if (!county) return { county: "", district: "", detail: value.trim() };
  const rest = text.slice(county.name.length).replace(/^台/, "臺");
  const district = county.districts.find((d) => rest.startsWith(d.name));
  if (!district) return { county: county.name, district: "", detail: rest.trim() };
  return { county: county.name, district: district.name, detail: rest.slice(district.name.length).trim() };
}

// 縣市、區域都選好而且有填其餘地址，才組成完整地址；否則回傳空字串
export function composeAddress(county: string, district: string, detail: string) {
  const zip = TW_COUNTIES.find((c) => c.name === county)?.districts.find((d) => d.name === district)?.zip;
  if (!zip || !detail.trim()) return "";
  return `${zip} ${county}${district}${detail.trim()}`;
}

// 收件地址：縣市、區域用下拉選單（自動帶出郵遞區號），路名門牌手動輸入
// name：放進隱藏欄位跟著表單送出；onChange：每次修改都把組好的地址交回去
export default function AddressFields({
  defaultValue = "",
  name,
  onChange,
  required,
  label = "收件地址",
  inputClass,
  labelClass,
}: {
  defaultValue?: string;
  name?: string;
  onChange?: (address: string) => void;
  required?: boolean;
  label?: string;
  inputClass: string;
  labelClass: string;
}) {
  const [initial] = useState(() => parseAddress(defaultValue));
  const [county, setCounty] = useState(initial.county);
  const [district, setDistrict] = useState(initial.district);
  const [detail, setDetail] = useState(initial.detail);
  // 還沒動過地址欄位時，表單照原樣送出舊地址，避免拆不出縣市的舊地址在儲存時被清空
  const [touched, setTouched] = useState(false);

  const districts = TW_COUNTIES.find((c) => c.name === county)?.districts ?? [];
  const zip = districts.find((d) => d.name === district)?.zip ?? "";
  // 其餘地址的長度上限：扣掉郵遞區號、縣市、區域
  const detailMax = Math.max(20, MAX_ADDRESS - 6 - county.length - district.length);

  function update(next: { county?: string; district?: string; detail?: string }) {
    setTouched(true);
    const c = next.county ?? county;
    const d = next.district ?? district;
    const t = next.detail ?? detail;
    onChange?.(composeAddress(c, d, t));
  }

  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className={`${labelClass} mb-1.5`}>{label}</legend>
      {name && (
        <input type="hidden" name={name} value={touched ? composeAddress(county, district, detail) : defaultValue} />
      )}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_1fr_88px]">
        <select
          value={county}
          required={required}
          aria-label="縣市"
          onChange={(e) => {
            setCounty(e.target.value);
            setDistrict("");
            update({ county: e.target.value, district: "" });
          }}
          className={inputClass}
        >
          <option value="">選擇縣市</option>
          {TW_COUNTIES.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={district}
          required={required}
          disabled={!county}
          aria-label="鄉鎮市區"
          onChange={(e) => {
            setDistrict(e.target.value);
            update({ district: e.target.value });
          }}
          className={`${inputClass} disabled:bg-mist disabled:text-ink/40`}
        >
          <option value="">{county ? "選擇區域" : "先選縣市"}</option>
          {districts.map((d) => (
            <option key={d.name} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
        <p
          aria-label="郵遞區號"
          className={`${inputClass} col-span-2 bg-mist text-center tabular-nums text-ink/60 sm:col-span-1`}
        >
          {zip || "郵遞區號"}
        </p>
      </div>
      <input
        value={detail}
        required={required}
        maxLength={detailMax}
        autoComplete="address-line1"
        aria-label="路名、門牌、樓層"
        onChange={(e) => {
          setDetail(e.target.value);
          update({ detail: e.target.value });
        }}
        placeholder="路名、巷弄、門牌、樓層，例如 忠孝東路一段1號5樓"
        className={inputClass}
      />
    </fieldset>
  );
}
