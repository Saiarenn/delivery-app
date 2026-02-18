export interface Point {
    type: 'Point';
    coordinates: [number, number]; // [longitude, latitude]
}

export interface PointGeoJSON {
    lat: number;
    lng: number;
}

// Transformer для работы с PostGIS geometry
export const geometryTransformer = {
    to: (point: PointGeoJSON | null): string | null => {
        if (!point) return null;
        // Генерируем ST_GeomFromText для INSERT/UPDATE
        return `SRID=4326;POINT(${point.lng} ${point.lat})`;
    },
    from: (value: any): PointGeoJSON | null => {
        if (!value) return null;
        // PostGIS возвращает geometry как объект с x, y
        if (typeof value === 'object' && value.x !== undefined && value.y !== undefined) {
            return {
                lng: value.x,
                lat: value.y
            };
        }
        return null;
    }
};
