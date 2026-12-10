import { BUILD_INFO } from './build-info.js';

document.getElementById('build').textContent = `Version ${BUILD_INFO.version} (${BUILD_INFO.env})`;
