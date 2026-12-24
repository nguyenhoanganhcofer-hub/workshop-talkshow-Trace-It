import Image from "next/image";
import Link from "next/link";

export default function BrandLink() {
  return (
    <Link href="/" className="flex items-center gap-2 font-black tracking-tight">
      <Image
        src="/logo-cofer.jpg"
        alt="Logo COFER"
        width={714}
        height={788}
        className="h-9 w-auto rounded-lg object-contain sm:h-10"
      />
      <span>
        TRACE IT<span className="text-[#e77b43]">!</span>
      </span>
    </Link>
  );
}
