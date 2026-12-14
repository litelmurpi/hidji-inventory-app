function HidjiMark({ className = '', variant = 'default' }) {
  const isOnDark = variant === 'onDark'

  return (
    <img
      aria-hidden="true"
      alt=""
      className={`${className} object-contain ${
        isOnDark
          ? 'brightness-0 invert'
          : 'dark:brightness-0 dark:invert'
      }`}
      src="/logo-hidji.png"
    />
  )
}

export default HidjiMark
