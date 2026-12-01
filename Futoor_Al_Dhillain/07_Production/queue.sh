#!/bin/bash
cd /home/user/Million-5playera/Futoor_Al_Dhillain/07_Production
python3 runway_make.py key 6.2 6.3 --force >> ../09_Runway/keys_redo.log 2>&1 &
python3 runway_make.py video 5.1 5.2 6.1 7.1 7.2 7.3 8.1 1.2 2.1 3.2 4.2 6.2 6.3 > ../09_Runway/vids_b.log 2>&1
echo QUEUE_DONE >> ../09_Runway/vids_b.log
