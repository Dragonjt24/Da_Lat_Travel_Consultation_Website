from apify_client import ApifyClient
from app.core.config import settings


def fetch_places_from_apify(search_term: str, max_places: int = 10):
    client = ApifyClient(settings.APIFY_API_TOKEN)

    # Cấu hình tham số cho Apify Google Maps Scraper Actor
    run_input = {
        "searchStringsArray": [search_term],
        "maxCrawledPlacesPerSearch": max_places,
        "language": "vi",
        "scrapeReviewerName": False,
    }

    # Chạy Actor và chờ hoàn tất
    run = client.actor("compass/crawler-google-places").call(run_input=run_input)

    places_data = []
    # Lấy dữ liệu kết quả từ Dataset
    for item in client.dataset(run["defaultDatasetId"]).iterate_items():
        location = item.get("location", {})
        places_data.append(
            {
                "id": item.get("id"),
                "google_place_id": item.get("placeId"),
                "name": item.get("name"),
                "address": item.get("address"),
                "description": item.get("description"),
                "price": item.get("price"),
                "open_time": item.get("openTime"),
                "close_time": item.get("closeTime"),
                "latitude": location.get("lat"),
                "longitude": location.get("lng"),
                "reviews_count": item.get("reviewsCount"),
            }
        )

    return places_data
