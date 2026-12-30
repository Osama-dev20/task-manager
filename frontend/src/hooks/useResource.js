import { useEffect, useState } from "react";
import api from "../utils/axiosinstance";
import { errorMessage } from "../utils/services";

export default function useResource(path) {
  const [result, setResult] = useState({ path: null, data: null, error: "", loading: true });
  const [version, setVersion] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    api.get(path, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ path, data, error: "", loading: false }); })
      .catch(err => { if (!controller.signal.aborted) setResult({ path, data: null, error: errorMessage(err), loading: false }); });
    return () => controller.abort();
  }, [path, version]);
  const refresh = () => { setResult(r => ({ ...r, loading: true, error: "" })); setVersion(v => v + 1); };
  if (!path) return { data: null, error: "", loading: false, refresh };
  return { ...(result.path === path ? result : { data: null, error: "", loading: Boolean(path) }), refresh };
}
