#!/usr/bin/env node
// Works out and checks where a branch may upload on DreamHost.
//   SFTP_USER=u SFTP_PATH=/home/u/gta6.mikethoene.com node scripts/deploy-target.mjs staging
// prints /home/u/gta6.mikethoene.com/staging
//
// main uploads to SFTP_PATH (the site's web root). staging uploads only to its
// staging/ child of that same folder. Anything that could reach outside the
// site folder is refused.
import { deployTarget } from './lib/deploy-target.mjs';

try {
  console.log(deployTarget(process.argv[2], process.env.SFTP_USER, process.env.SFTP_PATH));
} catch (e) {
  console.error(e.message);
  process.exit(1);
}
