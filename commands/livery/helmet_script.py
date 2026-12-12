import sys
import os
import shutil
from overlay import overlay_images
from replace_rgb import replace_color_channels as replace_rgb
from PIL import Image

def hexToTuple(hexStr):
    if hexStr[0] == "#":
        hexStr = string[1:]
    return tuple(int(hexStr[i:i + 2], 16) for i in (0, 2, 4))




design = str(sys.argv[1])
is_custom_design = design.lower().startswith('custom ')
c1 = str(sys.argv[2])
c2 = str(sys.argv[3])
c3 = str(sys.argv[4])
visor = str(sys.argv[6])
uid = str(sys.argv[7])
custom = str(sys.argv[8])
sponsor = str(sys.argv[9])
visor_image = str(sys.argv[5])


helmet_path = os.path.join('./commands/livery/temp', (uid + '.png'))
visor_path = os.path.join('./commands/livery/temp', (uid + 'visor.png'))
if custom == '0' and not is_custom_design:
    colour1 = hexToTuple(c1)
    colour2 = hexToTuple(c2)
    colour3 = hexToTuple(c3)


strip_path = os.path.join('./commands/livery/helmet/strips', os.path.basename(visor))
if not os.path.isfile(strip_path):
    raise ValueError('Invalid sunstrip selection.')

sponsors_on_helmet = True
sponsor_path = ""
if sponsor == "None":
    sponsors_on_helmet = False
else:
    sponsor_path = os.path.join('./commands/livery/helmet/sponsors/', sponsor)



if custom == '1':
    with Image.open(design) as user_image:
        user_image.resize((1024, 1024)).save(helmet_path)
elif is_custom_design:
    design_path = os.path.join('./commands/livery/helmet/designs', design + '.png')
    with Image.open(design_path) as user_image:
        user_image.resize((1024, 1024)).save(helmet_path)
else:
    design_path = os.path.join('./commands/livery/helmet/designs', design + '.png')
    replace_rgb(design_path, helmet_path, colour1, colour2, colour3)
if not is_custom_design:
    overlay_images(helmet_path, './commands/livery/helmet/decals.png', helmet_path)
visor_filename = os.path.basename(visor_image)
if not visor_filename.lower().endswith('.png'):
    visor_filename += '.png'
visor_image_path = os.path.join('./commands/livery/helmet/visors', visor_filename)
if not os.path.isfile(visor_image_path):
    raise ValueError('Invalid visor selection.')
shutil.copyfile(visor_image_path, visor_path)

if sponsors_on_helmet:
    overlay_images(helmet_path, sponsor_path, helmet_path)
overlay_images(helmet_path, strip_path, helmet_path)
overlay_images(helmet_path, visor_path, helmet_path)
print(helmet_path)
