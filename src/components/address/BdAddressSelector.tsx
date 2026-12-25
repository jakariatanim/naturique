"use client";

import { AlertCircle } from "lucide-react";
import { CustomSelect } from "@/components/common/CustomSelect";
import {
  BD_DIVISIONS,
  CUSTOM_UNION_OPTION,
  getDistrictsByDivision,
  getThanasByDistrict,
  getUnionsByThana,
} from "@/lib/bd-locations";

export interface BdAddressValue {
  division: string;
  district: string;
  thana: string;
  unionName: string;
  detailAddress: string;
}

interface BdAddressSelectorProps {
  value: BdAddressValue;
  onChange: (next: BdAddressValue) => void;
  onAutoDeliveryArea?: (area: "inside_dhaka" | "outside_dhaka") => void;
  error?: string;
  disabled?: boolean;
}

export function BdAddressSelector({
  value,
  onChange,
  onAutoDeliveryArea,
  error,
  disabled = false,
}: BdAddressSelectorProps) {
  const districts = getDistrictsByDivision(value.division);
  const thanas = getThanasByDistrict(value.division, value.district);
  const unionOptions = value.thana ? getUnionsByThana(value.thana) : [];
  const isCustomUnion =
    value.unionName === CUSTOM_UNION_OPTION ||
    (value.thana &&
      value.unionName !== "" &&
      !unionOptions.slice(0, -1).includes(value.unionName));

  const selectValueForUnion = isCustomUnion
    ? CUSTOM_UNION_OPTION
    : value.unionName;

  const handleDivisionChange = (division: string) => {
    onChange({
      division,
      district: "",
      thana: "",
      unionName: "",
      detailAddress: value.detailAddress,
    });
    if (division && division !== "ঢাকা") {
      onAutoDeliveryArea?.("outside_dhaka");
    }
  };

  const handleDistrictChange = (district: string) => {
    onChange({
      division: value.division,
      district,
      thana: "",
      unionName: "",
      detailAddress: value.detailAddress,
    });
    if (value.division === "ঢাকা" && district === "ঢাকা") {
      onAutoDeliveryArea?.("inside_dhaka");
    } else if (district) {
      onAutoDeliveryArea?.("outside_dhaka");
    }
  };

  const handleThanaChange = (thana: string) => {
    onChange({
      division: value.division,
      district: value.district,
      thana,
      unionName: "",
      detailAddress: value.detailAddress,
    });
  };

  const selectClass =
    "mt-1.5 h-11 w-full rounded-lg border border-sand bg-linen/50 px-3 text-sm text-espresso transition-colors focus:border-forest focus:outline-none disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {/* 1. বিভাগ */}
        <div>
          <label className="block text-sm font-medium text-espresso">
            বিভাগ (৮টি) *
          </label>
          <CustomSelect
            disabled={disabled}
            value={value.division}
            onChange={(val) => handleDivisionChange(val)}
            placeholder="বিভাগ নির্বাচন করুন"
            options={[
              { value: "", label: "বিভাগ নির্বাচন করুন" },
              ...BD_DIVISIONS.map((div) => ({
                value: div.name,
                label: div.name,
              })),
            ]}
            className={selectClass}
          />
        </div>

        {/* 2. জেলা */}
        <div>
          <label className="block text-sm font-medium text-espresso">
            জেলা (৬৪টি) *
          </label>
          <CustomSelect
            disabled={disabled || !value.division}
            value={value.district}
            onChange={(val) => handleDistrictChange(val)}
            placeholder={
              value.division ? "জেলা নির্বাচন করুন" : "প্রথমে বিভাগ নির্বাচন করুন"
            }
            options={[
              {
                value: "",
                label: value.division
                  ? "জেলা নির্বাচন করুন"
                  : "প্রথমে বিভাগ নির্বাচন করুন",
              },
              ...districts.map((dist) => ({
                value: dist.name,
                label: dist.name,
              })),
            ]}
            className={selectClass}
          />
        </div>

        {/* 3. থানা / উপজেলা */}
        <div>
          <label className="block text-sm font-medium text-espresso">
            থানা / উপজেলা *
          </label>
          <CustomSelect
            disabled={disabled || !value.district}
            value={value.thana}
            onChange={(val) => handleThanaChange(val)}
            placeholder={
              value.district ? "থানা নির্বাচন করুন" : "প্রথমে জেলা নির্বাচন করুন"
            }
            options={[
              {
                value: "",
                label: value.district
                  ? "থানা নির্বাচন করুন"
                  : "প্রথমে জেলা নির্বাচন করুন",
              },
              ...thanas.map((t) => ({
                value: t,
                label: t,
              })),
            ]}
            className={selectClass}
          />
        </div>

        {/* 4. ইউনিয়ন / ওয়ার্ড */}
        <div>
          <label className="block text-sm font-medium text-espresso">
            ইউনিয়ন / ওয়ার্ড / এলাকা *
          </label>
          <CustomSelect
            disabled={disabled || !value.thana}
            value={selectValueForUnion}
            onChange={(selected) => {
              if (selected === CUSTOM_UNION_OPTION) {
                onChange({ ...value, unionName: CUSTOM_UNION_OPTION });
              } else {
                onChange({ ...value, unionName: selected });
              }
            }}
            placeholder={
              value.thana
                ? "ইউনিয়ন / ওয়ার্ড নির্বাচন করুন"
                : "প্রথমে থানা নির্বাচন করুন"
            }
            options={[
              {
                value: "",
                label: value.thana
                  ? "ইউনিয়ন / ওয়ার্ড নির্বাচন করুন"
                  : "প্রথমে থানা নির্বাচন করুন",
              },
              ...unionOptions.map((u) => ({
                value: u,
                label: u,
              })),
            ]}
            className={selectClass}
          />
        </div>
      </div>

      {/* Custom union input if user chose "অন্যান্য (নিজে লিখুন)" */}
      {isCustomUnion && (
        <div>
          <label className="block text-xs font-medium text-forest">
            ইউনিয়ন / এলাকার নাম লিখুন *
          </label>
          <input
            type="text"
            disabled={disabled}
            value={value.unionName === CUSTOM_UNION_OPTION ? "" : value.unionName}
            onChange={(e) =>
              onChange({ ...value, unionName: e.target.value || CUSTOM_UNION_OPTION })
            }
            placeholder="আপনার ইউনিয়ন বা ওয়ার্ডের নাম লিখুন"
            className="mt-1 h-11 w-full rounded-lg border border-sand bg-linen/50 px-3.5 text-sm text-espresso placeholder:text-espresso-muted focus:border-forest focus:outline-none"
          />
        </div>
      )}

      {/* 5. বিস্তারিত ঠিকানা */}
      <div>
        <label className="block text-sm font-medium text-espresso">
          বিস্তারিত ঠিকানা (গ্রাম / সেক্টর / রোড / বাড়ি / ফ্ল্যাট) *
        </label>
        <textarea
          rows={3}
          disabled={disabled}
          value={value.detailAddress}
          onChange={(e) =>
            onChange({ ...value, detailAddress: e.target.value })
          }
          placeholder="যেমন: বাড়ি ১২, রোড ৫, সেক্টর ১০ অথবা গ্রাম/পাড়া, বাজারের পাশে"
          className="mt-1.5 w-full rounded-lg border border-sand bg-linen/50 px-3.5 py-2.5 text-sm text-espresso placeholder:text-espresso-muted transition-colors focus:border-forest focus:outline-none"
        />
      </div>

      {error && (
        <p className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-red-100/90 px-2.5 py-1 text-xs font-medium text-red-800">
          <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
