import IconSymbol from "../ui/IconSymbol.jsx";

function BadgeIcon({ name, className = "", size = 24 }) {
  return (
    <IconSymbol symbol={name} size={size} className={className} />
  );
}

export default BadgeIcon;
