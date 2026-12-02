import { getAvatarSrc } from '../../utils/avatars.js';

function InitialAvatar({ avatar, name = 'Member', size = 32, className = '' }) {
  const source = getAvatarSrc(avatar);
  const dimensions = { width: size, height: size };

  if (source) {
    return (
      <img
        src={source}
        alt=""
        style={dimensions}
        className={`shrink-0 rounded-full object-cover ${className}`.trim()}
      />
    );
  }

  return (
    <span
      style={dimensions}
      className={`flex shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] font-bold text-[#B45309] ${className}`.trim()}
    >
      {String(name).trim().charAt(0).toUpperCase() || 'M'}
    </span>
  );
}

export default InitialAvatar;
