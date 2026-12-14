interface LogoProps {
  className?: string;
}

export function Logo({ className = "h-8 w-8" }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="14" className="fill-[#123524] dark:fill-[#1A4731]" />
      <path
        d="M21 18.5C21 15.4624 23.4624 13 26.5 13H43.5C45.9853 13 48 15.0147 48 17.5C48 19.9853 45.9853 22 43.5 22H26.5C23.4624 22 21 24.4624 21 27.5C21 30.5376 23.4624 33 26.5 33H37.5C40.5376 33 43 35.4624 43 38.5C43 41.5376 40.5376 44 37.5 44H20.5C18.0147 44 16 46.0147 16 48.5C16 50.9853 18.0147 53 20.5 53H37.5C45.5081 53 52 46.5081 52 38.5"
        stroke="#F6F7F4"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M12 25.5C12 17.4919 18.4919 11 26.5 11H40"
        stroke="#D94B4B"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M24 53H37.5C45.5081 53 52 46.5081 52 38.5C52 33.2 48.8 28.7 44 26.8"
        stroke="#E5B84B"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
