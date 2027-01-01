import { Select } from "./ui";

// Every timezone the server knows, as region/city names.
export function TimezoneSelect({ label, value }: { label: string; value: string }) {
  const zones = Intl.supportedValuesOf("timeZone");
  const all = zones.includes(value) ? zones : [value, ...zones];
  return (
    <Select
      label={label}
      name="timezone"
      dir="ltr"
      defaultValue={value}
      options={all.map((zone) => ({ value: zone, label: zone.replaceAll("_", " ") }))}
    />
  );
}
