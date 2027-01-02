# Birthplace atlas · 来源与精度

`web/places-data.js` 是内置离线六列索引：[id, parent, name, level, lat, lon]。3,627 条记录包含 34 个省级地区、385 个市级条目、3,207 个区县级条目及新加坡。地区层级以资料本身为准，不强制直辖市、港澳地区具有三层结构。代码是检索与消歧用标识，不保证为当前官方代码。没有联网定位、地图 SDK、API Key 或地理编码请求。

## 来源和处理

- [ChinaGeoJson 的 info.json](https://github.com/zhChuXiao/ChinaGeoJson/blob/master/info.json)，2024 项目快照，所用 blob `759ca863f2c75092b733360e7257d6adbeb56f9f`；提取省、市、区县共 3,237 条地名、父级和代表点。项目 MIT 许可原文随附于 `web/places-data-LICENSE.txt`。上游为 DataV.GeoAtlas，详见 [DataV 坐标系文档](https://help.aliyun.com/zh/datav/datav-7-0/user-guide/map-data-format-1)。只提取地点事实，不包含边界图。中国大陆中心点按常见 GCJ-02 逆转换数值算法近似换算为 WGS84；港澳台源数据不额外套用大陆偏移。四位小数仅为存储精度，不代表真实精度。
- [twgeojson 的 twtown2010.2.json](https://github.com/ronnywang/twgeojson/blob/master/twtown2010.2.json)，2011 年资料，原始来源为国土资讯系统社会经济资料库共通平台；只从公开行政边界资料提取地点事实和近似代表点，未转载边界。按最大多边形的面积重心计算区级代表点，市县按区级面积加权。合并同一代码重复记录，共 22 个县市及 367 个乡镇市区条目。桃园县及其市镇乡名称依现今桃园市区形式调整。属于较早快照，可能遗漏新增、合并或改名地区，不应作为现行行政区划权威表。
- 保留项目此前的南安、德化、新加坡代表坐标。港澳台、新加坡使用对应 IANA 时区；中国大陆默认 Asia/Shanghai，其他历史或特殊钟表时间请手工校正。

城市或区县中心不是出生地点；地区很大、出生时刻接近宫位边界、历史区划或时区变更时，应核对实际坐标和出生地当时的钟表时间。程序保留手动输入入口，已有档案中的坐标不因数据更新而改变。商业发布前应再次核验上游数据授权、更新程度和坐标来源；本快照并不保证所有乡镇或最新行政变更全覆盖。
