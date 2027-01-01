const launch = document.querySelector('.suite-release-launch');
const dialog = document.querySelector('.suite-release-dialog');
launch.addEventListener('click', () => { dialog.showModal(); dialog.querySelector('button').focus(); });
dialog.querySelector('button').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => launch.focus());

// Keep release access alongside the program's existing Help controls.
function placeReleaseAccess() {
  const help = document.querySelector('.shared-suite-help, suite-help');
  if (help && launch.nextElementSibling !== help) help.before(launch);
}
placeReleaseAccess();
const placement = new MutationObserver(placeReleaseAccess);
placement.observe(document.body, { childList: true, subtree: true });
