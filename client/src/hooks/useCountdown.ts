import { useState, useEffect } from "react";
import { getCountdown, type CountdownValues } from "../utils/countdown";

export function useCountdown(): CountdownValues {
  const [countdown, setCountdown] = useState(getCountdown);

  useEffect(() => {
    const interval = setInterval(() => setCountdown(getCountdown()), 1000);
    return () => clearInterval(interval);
  }, []);

  return countdown;
}
