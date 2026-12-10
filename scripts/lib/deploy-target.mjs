export function deployTarget(branch, user, path) {
  if (branch !== 'main' && branch !== 'staging') throw new Error(`Only main and staging deploy, not "${branch}".`);
  user = (user || '').trim();
  path = (path || '').trim();
  if (!/^[a-z0-9_][a-z0-9_.-]*$/i.test(user)) throw new Error('SFTP_USER is missing or not a plain user name.');
  if (!path) throw new Error('SFTP_PATH is missing.');
  if (!path.startsWith('/')) throw new Error('SFTP_PATH must be an absolute path such as /home/USER/gta6.example.com.');
  if (/[\s'"`$\\;&|<>*?]/.test(path)) throw new Error('SFTP_PATH contains characters that are not allowed.');
  const parts = path.split('/').filter(Boolean);
  if (parts.some((p) => p === '.' || p === '..')) throw new Error('SFTP_PATH must not contain . or .. segments.');
  if (parts.length < 3 || parts[0] !== 'home' || parts[1] !== user) {
    throw new Error(`SFTP_PATH must be a site folder inside /home/${user}/, for example /home/${user}/gta6.example.com.`);
  }
  if (parts[parts.length - 1] === 'staging') throw new Error('SFTP_PATH must be the production web root, not its staging/ folder.');
  const root = `/${parts.join('/')}`;
  return branch === 'main' ? root : `${root}/staging`;
}
