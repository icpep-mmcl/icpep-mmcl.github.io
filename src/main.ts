import "./style.css";

const collageElement = document.querySelector<HTMLDivElement>("#collage");
const postGridElement = document.querySelector<HTMLDivElement>("#post-grid");
const postStatusElement = document.querySelector<HTMLParagraphElement>("#post-status");

if (!collageElement) {
  throw new Error("The collage container is missing.");
}

if (!postGridElement) {
  throw new Error("The Facebook post grid is missing.");
}

if (!postStatusElement) {
  throw new Error("The Facebook post status is missing.");
}

const collage = collageElement;
const postGrid = postGridElement;
const postStatus = postStatusElement;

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

type FacebookPost = {
  id: string;
  caption: string;
  url: string;
  imageUrl: string | null;
};

const postLayouts = [
  "feature",
  "portrait",
  "square",
  "square",
  "square",
  "portrait",
  "square",
  "wide",
] as const;

void loadFacebookPosts().catch((error: unknown) => {
  console.error("Failed to load Facebook posts.", error);
  postStatus.textContent = "Facebook posts are currently unavailable.";
  postStatus.hidden = false;
});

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

async function loadFacebookPosts(): Promise<void> {
  const response = await fetch(`${import.meta.env.BASE_URL}posts.json`, {
    cache: "no-cache",
  });

  if (!response.ok) {
    throw new Error(`Facebook posts request failed with status ${response.status}.`);
  }

  const payload: unknown = await response.json();
  if (!Array.isArray(payload) || !payload.every(isFacebookPost)) {
    throw new Error("The Facebook posts response has an invalid format.");
  }

  const posts = payload.slice(0, 24);
  postGrid.replaceChildren(
    ...posts.map((post, index) =>
      formatPostCard(post, postLayouts[index % postLayouts.length]),
    ),
  );

  postStatus.textContent = posts.length
    ? ""
    : "No Facebook posts are available right now.";
  postStatus.hidden = posts.length > 0;
}

function isFacebookPost(value: unknown): value is FacebookPost {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === "string" &&
    typeof value.caption === "string" &&
    typeof value.url === "string" &&
    (typeof value.imageUrl === "string" || value.imageUrl === null)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function formatPostCard(
  post: FacebookPost,
  layout: (typeof postLayouts)[number],
): HTMLElement {
  const card = document.createElement("article");
  card.className = `post-card post-card--${layout}`;

  if (post.imageUrl) {
    const image = document.createElement("img");
    image.className = "post-card__image";
    image.src = post.imageUrl;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    card.append(image);
  } else {
    card.classList.add("post-card--empty");
  }

  const overlay = document.createElement("div");
  overlay.className = "post-card__overlay";

  const preview = document.createElement("a");
  preview.className = "post-card__preview";
  preview.textContent = post.caption;
  preview.href = post.url;
  preview.target = "_blank";
  preview.rel = "noopener noreferrer";

  overlay.append(preview);
  card.append(overlay);
  return card;
}
