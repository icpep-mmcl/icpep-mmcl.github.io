import "./style.css";

const collage = document.querySelector<HTMLDivElement>("#collage");

if (!collage) {
  throw new Error("The collage container is missing.");
}

const galleryImages = Object.values(
  import.meta.glob<string>(
    "./assets/gallery/*.{avif,gif,jpeg,jpg,png,webp}",
    {
      eager: true,
      import: "default",
      query: "?url",
    },
  ),
);

const rowLayouts = [
  [3, 3, 2, 4],
  [2, 4, 3, 3],
  [4, 2, 3, 3],
  [3, 2, 4, 3],
  [4, 3, 2, 3],
  [2, 3, 4, 3],
];
const shuffledImages = shuffle([...galleryImages]);

rowLayouts.forEach((layout, rowIndex) => {
  const row = document.createElement("div");
  row.className = "marquee-row";

  const track = document.createElement("div");
  track.className = "marquee-track";
  track.style.setProperty("--marquee-duration", `${32 + rowIndex * 5}s`);

  const group = document.createElement("div");
  group.className = "marquee-group";

  layout.forEach((span, tileIndex) => {
    const tile = document.createElement("div");
    tile.className = "tile";
    tile.style.setProperty("--tile-span", String(span));

    const imageIndex = rowIndex * layout.length + tileIndex;
    const imageUrl = shuffledImages.length
      ? shuffledImages[imageIndex % shuffledImages.length]
      : undefined;

    if (imageUrl) {
      const image = document.createElement("img");
      image.src = imageUrl;
      image.alt = "";
      image.loading = "eager";
      image.decoding = "async";
      tile.append(image);
    } else {
      tile.classList.add("tile--empty");
    }

    group.append(tile);
  });

  track.append(group, group.cloneNode(true));
  row.append(track);
  collage.append(row);
});

function shuffle<T>(items: T[]): T[] {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [items[index], items[randomIndex]] = [items[randomIndex], items[index]];
  }

  return items;
}
