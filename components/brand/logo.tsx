import Image from "next/image";

export function Logo({
  variant = "header",
  priority = false,
}: {
  variant?: "header" | "hero";
  priority?: boolean;
}) {
  const hero = variant === "hero";
  return (
    <Image
      src="/brand/logo.png"
      alt="STYLLUS BARBEARIA"
      width={1600}
      height={1007}
      priority={priority}
      className={hero ? "mx-auto h-auto w-full max-w-[340px]" : "h-auto w-[196px] max-w-full object-contain object-left"}
    />
  );
}
