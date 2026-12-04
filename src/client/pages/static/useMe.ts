import { useEffect, useState } from "react";
import { api } from "../../lib.ts";

export const useMe = () => {
  const [me, setMe] = useState<{ name: string } | null | undefined>(undefined);
  useEffect(() => void api<{ name: string }>("/api/me").then(setMe, () => setMe(null)), []);
  return me;
};
