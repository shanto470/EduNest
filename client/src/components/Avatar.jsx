export default function Avatar({ user, size = 'h-9 w-9', text = 'text-sm' }) {
  if (user?.profilePicture) {
    return <img src={user.profilePicture} alt="" className={`${size} rounded-full object-cover ring-2 ring-white`} onError={(e) => { e.currentTarget.style.display = 'none'; }} />;
  }
  return (
    <span className={`${size} ${text} inline-flex items-center justify-center rounded-full bg-linear-to-br from-indigo-500 to-violet-600 font-bold text-white ring-2 ring-white`}>
      {(user?.name || '?')[0].toUpperCase()}
    </span>
  );
}
