import Theme2027 from "@/components/edition27/theme/Theme2027";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Theme 2027: The Middle Ground",
  description:
    "The Middle Ground: the art and beauty of the in-between. The Design POV 2027 theme explores design that lives between opposing ideas, contexts and perspectives.",
  path: "/edition-2027/theme",
});

export default function ThemePage2027() {
  return <Theme2027 />;
}
