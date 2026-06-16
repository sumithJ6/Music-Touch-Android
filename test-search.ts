import YTMusic from "ytmusic-api";
const ytm = new YTMusic();
ytm.initialize().then(async () => {
  const sections = await ytm.getHomeSections();
  console.log("Sections count:", sections.length);
  sections.forEach((s, idx) => {
    console.log(`Section ${idx}: ${s.title}`);
    if (s.contents && s.contents.length > 0) {
      console.log(`-- Content types in section ${idx}:`, s.contents.map(c => c.type).slice(0, 5));
      console.log(`-- First content sample:`, JSON.stringify(s.contents[0], null, 2));
    }
  });
});
