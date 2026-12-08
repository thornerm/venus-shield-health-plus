import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { isNativeApp } from '@/lib/nativeApp';

// Slide-in push on screen change, inside the native shell only.
export default function NativeRouteTransition({ children }) {
  const { pathname } = useLocation();

  if (!isNativeApp()) return children;

  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}