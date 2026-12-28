import MandirDetail from "@/components/mandir/MandirDetail";
import { mandirBySlug } from "@/lib/mandirs";

/** The Mandir page: Shri Khatu Shyam Ji Mandir, the main dham, with its whole story, darshan times and how to reach it. */
export default function MandirPage() {
  return <MandirDetail mandir={mandirBySlug("khatu-shyam-ji")!} />;
}
