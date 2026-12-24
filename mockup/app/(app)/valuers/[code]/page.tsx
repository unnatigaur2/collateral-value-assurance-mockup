import { notFound } from "next/navigation";
import { FirmScreen } from "../../../../components/firm-screen.tsx";
import { firmOf } from "../../../../data/firms.ts";

export default async function Page({ params }: { params: Promise<{ code: string }> }): Promise<React.JSX.Element> {
  const { code } = await params;
  if (!firmOf(code)) notFound();
  return <FirmScreen code={code} />;
}
