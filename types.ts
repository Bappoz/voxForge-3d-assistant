
export type ShapeType = 'box' | 'sphere' | 'cylinder' | 'torus';

export interface LightingConfig {
  ambientIntensity: number;
  mainIntensity: number;
  mainColor: string;
  position: { x: number; y: number; z: number };
}

export interface DeformationConfig {
  distort: number; // General factor
  speed: number;
  frequency: number;
  amplitude: number;
  octaves: number;
}

export interface ObjectConfig {
  shape: ShapeType;
  width: number;
  height: number;
  depth: number;
  color: string;
  wireframe: boolean;
  roughness: number;
  metalness: number;
  lighting: LightingConfig;
  deformation: DeformationConfig;
}

export interface SearchCitation {
  web?: {
    uri: string;
    title: string;
  };
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  citations?: SearchCitation[];
}
