const fs = require('fs');

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');

  // Capacitor sometimes locks orientation via settings or it just defaults to undefined behavior.
  // explicitly tell Android to handle orientation changes by rotating
  if (!manifest.includes('android:screenOrientation="unspecified"')) {
     manifest = manifest.replace(
       /android:launchMode="singleTask"/,
       'android:launchMode="singleTask"\n            android:screenOrientation="unspecified"'
     );
     fs.writeFileSync(manifestPath, manifest, 'utf8');
     console.log('Added android:screenOrientation="unspecified" to AndroidManifest.xml');
  }
}
