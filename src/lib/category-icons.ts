export function getCategoryIconPath(categoryName: string): string {
  const name = (categoryName || "").toLowerCase();

  if (
    name.includes("non-veg") ||
    name.includes("nonveg") ||
    name.includes("non veg") ||
    name.includes("chicken") ||
    name.includes("mutton") ||
    name.includes("meat") ||
    name.includes("egg") ||
    name.includes("fish")
  ) {
    return "/icons/categories/nonveg.svg";
  }

  if (
    name.includes("rice") ||
    name.includes("chawal") ||
    name.includes("biryani") ||
    name.includes("pulao") ||
    name.includes("khichdi")
  ) {
    return "/icons/categories/rice.svg";
  }

  if (
    name.includes("roti") ||
    name.includes("naan") ||
    name.includes("chapati") ||
    name.includes("paratha") ||
    name.includes("bread") ||
    name.includes("phulka")
  ) {
    return "/icons/categories/roti.svg";
  }

  if (name.includes("dal") || name.includes("lentil") || name.includes("kadhi")) {
    return "/icons/categories/dal.svg";
  }

  if (
    name.includes("sabzi") ||
    name.includes("sabji") ||
    name.includes("curry") ||
    name.includes("paneer") ||
    name.includes("bhaji") ||
    name.includes("veg")
  ) {
    return "/icons/categories/sabzi.svg";
  }

  if (
    name.includes("snack") ||
    name.includes("samosa") ||
    name.includes("chaat") ||
    name.includes("poha") ||
    name.includes("nashta") ||
    name.includes("breakfast") ||
    name.includes("starter")
  ) {
    return "/icons/categories/snacks.svg";
  }

  if (
    name.includes("sweet") ||
    name.includes("mithai") ||
    name.includes("dessert") ||
    name.includes("halwa") ||
    name.includes("gulab") ||
    name.includes("kheer")
  ) {
    return "/icons/categories/sweets.svg";
  }

  if (
    name.includes("drink") ||
    name.includes("chai") ||
    name.includes("tea") ||
    name.includes("coffee") ||
    name.includes("lassi") ||
    name.includes("juice") ||
    name.includes("beverage")
  ) {
    return "/icons/categories/drinks.svg";
  }

  return "/icons/categories/plate.svg";
}
