import YTMusic from "ytmusic-api";
const ytm = new YTMusic();
ytm.initialize().then(async () => {
  const upNexts = await ytm.getUpNexts("pzaNexXFWpA");
  console.log("UpNexts:", upNexts.slice(0, 1));
});
