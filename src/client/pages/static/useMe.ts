import { useEffect, useState } from "react";
import { api } from "../../lib.ts";

export const useMe = () => {
  const [me, setMe] = useState<{ name: string; admin: boolean } | null | undefined>(undefined);
  useEffect(() => void api<{ name: string; admin: boolean }>("/api/me").then(setMe, () => setMe(null)), []);
  return me;
};
