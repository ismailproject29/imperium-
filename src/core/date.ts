const START = Date.UTC(2030, 0, 1);
const fmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export const formatGameDate = (day: number) => fmt.format(new Date(START + day * 86_400_000));
