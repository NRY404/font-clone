import cv2
import numpy as np
import os
import random
from PIL import Image, ImageDraw, ImageFont

CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"

def train_font_model(sample_paths: list, characters: list, output_path: str) -> dict:
    feature_vector = {
        'avg_stroke_width': 2.5,
        'slant_angle': 0.0,
        'aspect_ratio': 0.9,
        'baseline_offset': 0.1,
        'weight': 'normal',
        'style': 'regular'
    }
    
    try:
        for path in sample_paths[:3]:
            if os.path.exists(path):
                img = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
                if img is not None:
                    contours, _ = cv2.findContours(255 - img, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
                    if contours:
                        cnt = max(contours, key=cv2.contourArea)
                        x, y, w, h = cv2.boundingRect(cnt)
                        feature_vector['aspect_ratio'] = w / h if h > 0 else 1.0
                        break
    except Exception:
        pass
    
    import pickle
    with open(output_path, 'wb') as f:
        pickle.dump(feature_vector, f)
    
    return feature_vector

def generate_handwriting_image(text: str, font_model, output_path: str, style_params: dict = {}):
    try:
        import pickle
        with open(font_model.model_path, 'rb') as f:
            features = pickle.load(f)
    except:
        features = {'avg_stroke_width': 2.5, 'aspect_ratio': 0.9}
    
    params = {
        'font_size': style_params.get('font_size', 48),
        'line_spacing': style_params.get('line_spacing', 1.5),
        'letter_spacing': style_params.get('letter_spacing', 0.1),
        'slant_angle': style_params.get('slant_angle', features.get('slant_angle', 0)),
        'noise_level': style_params.get('noise_level', 0.02),
        'paper_texture': style_params.get('paper_texture', True),
        'ink_bleed': style_params.get('ink_bleed', False)
    }
    
    lines = text.split('\n')
    char_width = params['font_size']
    char_height = int(params['font_size'] * 1.2)
    line_height = int(char_height * params['line_spacing'])
    
    max_chars = max(len(line) for line in lines)
    img_width = max_chars * int(char_width * (1 + params['letter_spacing'])) + 100
    img_height = len(lines) * line_height + 100
    
    img = Image.new('RGB', (img_width, img_height), color='white')
    draw = ImageDraw.Draw(img)
    
    if params['paper_texture']:
        add_paper_texture(img)
    
    try:
        font = ImageFont.truetype("arial.ttf", params['font_size'])
    except:
        font = ImageFont.load_default()
    
    x_offset = 50
    y_offset = 50
    
    for line in lines:
        current_x = x_offset
        for char in line:
            char_img = generate_char_image(char, font, params, features)
            random_x = int(np.random.normal(0, 2))
            random_y = int(np.random.normal(0, 1))
            random_rot = np.random.normal(0, 0.5)
            
            char_img = char_img.rotate(random_rot, expand=True)
            img.paste(char_img, (current_x + random_x, y_offset + random_y), char_img)
            
            char_advance = int(char_width * (1 + params['letter_spacing']) + np.random.normal(0, 3))
            current_x += char_advance
        
        y_offset += line_height
    
    if params['ink_bleed']:
        apply_ink_bleed(img)
    
    if params['noise_level'] > 0:
        add_noise(img, params['noise_level'])
    
    img.save(output_path)

def generate_char_image(char, font, params, features):
    char_size = params['font_size']
    img = Image.new('RGBA', (char_size * 2, char_size * 2), color=(255, 255, 255, 0))
    draw = ImageDraw.Draw(img)
    
    bbox = draw.textbbox((0, 0), char, font=font)
    char_width = bbox[2] - bbox[0]
    char_height = bbox[3] - bbox[1]
    
    x = (img.width - char_width) // 2
    y = (img.height - char_height) // 2 + int(params['font_size'] * 0.1)
    
    stroke_width = int(features.get('avg_stroke_width', 2.5))
    
    draw.text((x, y), char, font=font, fill='black')
    
    if params['slant_angle'] != 0:
        img = img.rotate(params['slant_angle'], expand=True)
    
    return img

def add_paper_texture(img):
    arr = np.array(img)
    noise = np.random.normal(0, 3, arr.shape).astype(np.int16)
    arr = np.clip(arr + noise, 0, 255).astype(np.uint8)
    img.paste(Image.fromarray(arr))

def apply_ink_bleed(img):
    arr = np.array(img)
    blurred = cv2.GaussianBlur(arr, (3, 3), 0)
    mask = arr[..., 0] < 100
    arr[mask] = blurred[mask]
    img.paste(Image.fromarray(arr))

def add_noise(img, level):
    arr = np.array(img)
    noise = np.random.normal(0, level * 255, arr.shape[:2]).astype(np.int16)
    arr[..., :3] = np.clip(arr[..., :3] + noise[..., np.newaxis], 0, 255).astype(np.uint8)
    img.paste(Image.fromarray(arr))